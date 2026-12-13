/** Thumbnail cards and the full-resolution photo + editable state live in
 * different stores. Transactions commit both together. Reading the shelf
 * never deserializes a wardrobe or decodes a full-size photograph. */
export interface Card {
  id: number;
  name: string;
  title: string;
  scene: string;
  saveKey: string;
  created: number;
  thumbnail: Blob;
  pieces: { name: string; size?: number }[];
}
export interface Page {
  photo: Blob;
  raw: string;
}

function openAlbum(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('paper-couture-lookbook', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('cards', { keyPath: 'id', autoIncrement: true });
      request.result.createObjectStore('pages');
    };
    request.onerror = () => reject(request.error);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new Error('Blocked'));
    };
    request.onsuccess = () => {
      if (blocked) request.result.close();
      else resolve(request.result);
    };
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  run: (cards: IDBObjectStore, pages: IDBObjectStore) => () => T,
) {
  const db = await openAlbum();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(['cards', 'pages'], mode);
      tx.onabort = () => reject(tx.error);
      try {
        const result = run(tx.objectStore('cards'), tx.objectStore('pages'));
        tx.oncomplete = () => resolve(result());
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

export function saveLook(card: Omit<Card, 'id'>, page: Page) {
  return transact('readwrite', (cards, pages) => {
    const added = cards.add(card);
    added.onsuccess = () => {
      try {
        pages.add(page, added.result);
      } catch {
        pages.transaction.abort();
      }
    };
    return () => Number(added.result);
  });
}

export function removeLook(id: number) {
  return transact('readwrite', (cards, pages) => {
    cards.delete(id);
    pages.delete(id);
    return () => undefined;
  });
}

export function listLooks() {
  return transact('readonly', (cards) => {
    const all = cards.getAll() as IDBRequest<Card[]>;
    return () => all.result;
  });
}

export function readLook(id: number) {
  return transact('readonly', (_, pages) => {
    const page = pages.get(id) as IDBRequest<Page | undefined>;
    return () => page.result;
  });
}
