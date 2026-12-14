import { PAPERS } from './index';
import type { PaperDesign } from './types';
import { checkSource, decodeRetained, FORMAT, readPaperFile, type PaperImageSource } from './personalFiles';
import { printId } from './personalDigest';

/** Coordinates from the top left of the unfolded square. Scale is the longer
 * image edge as a fraction of the paper. Turn is clockwise in degrees. */
export interface PersonalRecipe {
  imageId: string;
  name: string;
  style: 'tile' | 'single';
  x: number;
  y: number;
  scale: number;
  turn: number;
  ground: string;
  reverse: string;
}

interface ImageEntry extends PaperImageSource {
  id: string;
  digest: string;
  width: number;
  height: number;
  created: number;
}

export interface PersonalImage extends PaperImageSource {
  id: string;
  width: number;
  height: number;
  tile: HTMLImageElement;
  /** Only on the result of importing an exported Paper Couture paper. */
  recipe?: PersonalRecipe;
}

interface PaperEntry {
  id: string;
  recipe: PersonalRecipe;
  created: number;
}
const images = new Map<string, PersonalImage>();
const papers = new Map<string, { design: PaperDesign; recipe: PersonalRecipe }>();

export function listPersonalImages() {
  return [...images.values()].reverse();
}
export function listPersonalPapers() {
  return [...papers.values()].reverse().map((p) => p.design);
}
export function personalRecipe(id: string) {
  const item = papers.get(id);
  return item && { ...item.recipe };
}

export function defaultPersonalRecipe(image: PersonalImage): PersonalRecipe {
  return {
    imageId: image.id,
    name: image.name,
    style: image.single ? 'single' : 'tile',
    x: 0.5,
    y: 0.5,
    scale: image.single ? 0.5 : 0.3,
    turn: 0,
    ground: '#fff2d7',
    reverse: '#143f49',
  };
}

const validColour = (value: unknown) => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);
function recipeFor(value: unknown, imageId: string): PersonalRecipe {
  const r = value as PersonalRecipe;
  if (
    !r ||
    r.imageId !== imageId ||
    (r.style !== 'tile' && r.style !== 'single') ||
    ![r.x, r.y, r.scale, r.turn].every(Number.isFinite) ||
    r.x < -1 ||
    r.x > 2 ||
    r.y < -1 ||
    r.y > 2 ||
    r.scale < 0.02 ||
    r.scale > 4 ||
    Math.abs(r.turn) > 3600 ||
    !validColour(r.ground) ||
    !validColour(r.reverse)
  )
    throw new Error('Please check the scale, position and colours of this paper.');
  if (typeof r.name !== 'string' || !r.name.trim() || r.name.trim().length > 60 || /[<>\u0000-\u001f]/.test(r.name))
    throw new Error('Give the paper a name of 1 to 60 characters without angle brackets.');
  // Fix the field order and discard unrelated data before hashing or storing.
  return {
    imageId,
    name: r.name.trim(),
    style: r.style,
    x: r.x,
    y: r.y,
    scale: r.scale,
    turn: ((r.turn % 360) + 360) % 360,
    ground: r.ground.toLowerCase(),
    reverse: r.reverse.toLowerCase(),
  };
}

/** Only the ink moves with the print controls. The existing texture renderer
 * supplies the grain, sheet orientation and back-face coordinate convention. */
export function makePersonalPaper(
  recipe: PersonalRecipe,
  id = 'personal-preview',
  image: (Omit<PersonalImage, 'tile'> & { tile: HTMLImageElement | HTMLCanvasElement }) | undefined = images.get(
    recipe.imageId,
  ),
): PaperDesign {
  if (!image) throw new Error('Bring in the picture for this paper first.');
  const t = recipeFor(recipe, image.id),
    { tile, pixel, ratio } = image;
  const front = (ctx: CanvasRenderingContext2D, size: number) => {
    const edge = size * t.scale,
      w = edge * Math.min(1, ratio),
      h = edge / Math.max(1, ratio);
    ctx.save();
    try {
      ctx.translate(t.x * size, t.y * size);
      ctx.rotate((t.turn * Math.PI) / 180);
      ctx.imageSmoothingEnabled = !pixel;
      if (t.style === 'single') ctx.drawImage(tile, -w / 2, -h / 2, w, h);
      else {
        const pattern = ctx.createPattern(tile, 'repeat');
        if (!pattern) throw new Error('The image could not be tiled.');
        pattern.setTransform(new DOMMatrix().translate(-w / 2, -h / 2).scale(w / image.width, h / image.height));
        ctx.fillStyle = pattern;
        // Covers the square after the largest permitted shift and rotation.
        ctx.fillRect(-4 * size, -4 * size, 8 * size, 8 * size);
      }
    } finally {
      ctx.restore();
    }
  };
  return {
    id,
    hidden: true,
    name: t.name,
    reverse: t.reverse,
    note: t.style === 'single' ? 'One picture on your paper.' : 'A repeating print from your collection.',
    drawFront(ctx, size) {
      ctx.fillStyle = t.ground;
      ctx.fillRect(0, 0, size, size);
      front(ctx, size);
    },
    drawBack(ctx, size) {
      ctx.fillStyle = t.reverse;
      ctx.fillRect(0, 0, size, size);
    },
    placement: { kind: 'slide', limit: 0.5, frontGround: t.ground, backGround: t.reverse, front },
  };
}

// Only an immutable paper ID is needed in existing board and Undo records.
// Sources with different repeat dimensions may share the same PNG.
const stores = ['images', 'pictures', 'papers'] as const;
type Store = (typeof stores)[number];
const unavailable = 'My papers could not use local storage. Try a browser with site data enabled.';
let database: Promise<IDBDatabase> | undefined;
function open() {
  if (!database)
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('paper-couture.my-papers', 1);
      let expired = false;
      const timeout = setTimeout(() => {
        expired = true;
        reject(new Error(unavailable));
      }, 5000);
      request.onerror = () => {
        clearTimeout(timeout);
        reject(new Error(unavailable));
      };
      request.onupgradeneeded = () => {
        for (const name of stores)
          request.result.createObjectStore(name, name === 'pictures' ? {} : { keyPath: 'id' });
      };
      request.onsuccess = () => {
        clearTimeout(timeout);
        const db = request.result;
        if (expired) {
          db.close();
          return;
        }
        db.onversionchange = db.onclose = () => {
          db.close();
          database = undefined;
        };
        resolve(db);
      };
    }).catch((e) => {
      database = undefined;
      throw e;
    });
  return database;
}

async function read<T>(store: Store, id?: string): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const table = db.transaction(store).objectStore(store);
    const request = id ? table.get(id) : table.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error(unavailable));
  });
}

/** Do the checks and writes in a single transaction to protect other tabs.
 * Do not register an image or a recipe until its commit has succeeded. */
async function write(work: (tx: IDBTransaction, stop: (message: string) => void) => void) {
  const db = await open().catch(() => {
    throw new Error(unavailable);
  });
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([...stores], 'readwrite');
    let reason = '';
    tx.oncomplete = () => resolve();
    tx.onabort = () =>
      reject(new Error(reason || 'This paper could not be stored. Check available space on this device.'));
    const stop = (message: string) => {
      reason = message;
      tx.abort();
    };
    work(tx, stop);
  });
}

const imageKey = (digest: string, source: PaperImageSource) =>
  printId(JSON.stringify([digest, source.ratio, source.pixel, source.single]));
const paperKey = async (recipe: PersonalRecipe) => 'personal-' + (await printId(JSON.stringify(recipe)));

function register(entry: PaperEntry) {
  const found = papers.get(entry.id);
  if (found) return found.design;
  const design = makePersonalPaper(entry.recipe, entry.id);
  papers.set(entry.id, { design, recipe: entry.recipe });
  PAPERS.push(design);
  return design;
}

export async function savePersonalPaper(input: PersonalRecipe) {
  const recipe = recipeFor(input, input.imageId);
  if (!images.has(recipe.imageId)) throw new Error('The picture for this paper is missing.');
  const entry = { id: await paperKey(recipe), recipe, created: Date.now() };
  await write((tx, stop) => {
    const request = tx.objectStore('images').get(recipe.imageId);
    request.onsuccess = () => {
      if (!request.result) return stop('This picture was removed in another tab. Please bring it in again.');
      const table = tx.objectStore('papers'),
        old = table.get(entry.id);
      old.onsuccess = () => {
        // A portable copy can repair a corrupt recipe stored under this ID.
        // IDs come exclusively from the normalized recipe above.
        if (JSON.stringify(old.result?.recipe) !== JSON.stringify(recipe))
          table.put({ ...entry, created: old.result?.created ?? entry.created });
      };
    };
  });
  return register(entry);
}

function remember(entry: ImageEntry, tile: HTMLImageElement) {
  const { id, width, height, name, ratio, single, pixel } = entry;
  if (images.has(id)) {
    URL.revokeObjectURL(tile.src);
    return images.get(id)!;
  }
  const image: PersonalImage = Object.freeze({ id, width, height, name, ratio, single, pixel, tile });
  images.set(id, image);
  return image;
}

export async function importPaperImage(file: File): Promise<PersonalImage> {
  const { source, png, recipe } = await readPaperFile(file);
  const digest = await printId(png),
    id = await imageKey(digest, source);
  const settings = recipe !== undefined ? recipeFor(recipe, id) : undefined;
  const tile = await decodeRetained(png);
  let entry: ImageEntry = {
    ...source,
    id,
    digest,
    width: tile.naturalWidth,
    height: tile.naturalHeight,
    created: Date.now(),
  };
  try {
    await write((tx, stop) => {
      const table = tx.objectStore('images'),
        readImages = table.getAll();
      readImages.onsuccess = () => {
        const all = readImages.result as ImageEntry[],
          existing = all.find((e) => e.id === id);
        if (existing) {
          try {
            checkSource(existing);
            entry = { ...entry, created: existing.created, name: existing.name };
          } catch {
            /* The validated import restores the source metadata as well. */
          }
        } else {
          // Bound the set decoded at startup on small devices.
          const total = all.reduce((s, e) => s + e.width * e.height, 0);
          if (all.length >= 64 || total + entry.width * entry.height > 64_000_000)
            return stop('The picture collection is full. Remove an unused picture or try a smaller image.');
        }
        // Reimporting a paper can restore a missing PNG without editing any saved boards.
        tx.objectStore('pictures').put(png, digest);
        table.put(entry);
      };
    });
  } catch (e) {
    URL.revokeObjectURL(tile.src);
    throw e;
  }
  const image = remember(entry, tile);
  return settings ? { ...image, recipe: settings } : image;
}

export async function removeUnusedImage(id: string) {
  await write((tx, stop) => {
    const saved = tx.objectStore('papers').getAll();
    saved.onsuccess = () => {
      if (saved.result.some((p: PaperEntry) => p.recipe.imageId === id))
        return stop('A saved paper still uses this picture.');
      const table = tx.objectStore('images'),
        all = table.getAll();
      all.onsuccess = () => {
        const entries = all.result as ImageEntry[],
          image = entries.find((e) => e.id === id);
        if (!image) return;
        table.delete(id);
        if (!entries.some((e) => e.digest === image.digest && e.id !== id))
          tx.objectStore('pictures').delete(image.digest);
      };
    };
  });
  const image = images.get(id);
  if (image) URL.revokeObjectURL(image.tile.src);
  images.delete(id);
}

export async function exportPersonalPaper(id: string) {
  const recipe = personalRecipe(id);
  if (!recipe) throw new Error('Choose a saved paper to export.');
  const image = await read<ImageEntry>('images', recipe.imageId);
  if (!image) throw new Error('The picture for this paper is missing.');
  const blob = await read<Blob>('pictures', image.digest);
  if (!blob || (await printId(blob)) !== image.digest) throw new Error('The saved picture is unreadable.');
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('The picture could not be exported.'));
    reader.readAsDataURL(blob);
  });
  const { name, ratio, pixel, single } = image;
  return new Blob(
    [JSON.stringify({ format: FORMAT, version: 1, image: { name, ratio, pixel, single, src }, recipe })],
    { type: 'application/json' },
  );
}

async function hydrate() {
  let skipped = 0;
  const sources = await read<ImageEntry[]>('images'),
    saved = await read<PaperEntry[]>('papers');
  // Decode one at a time to limit memory use. Corruption is local to an entry.
  for (const source of sources.sort((a, b) => a.created - b.created)) {
    if (images.has(source.id)) continue;
    try {
      checkSource(source);
      if ((await imageKey(source.digest, source)) !== source.id) throw new Error();
      const blob = await read<Blob>('pictures', source.digest);
      if (!(blob instanceof Blob) || (await printId(blob)) !== source.digest) throw new Error();
      const tile = await decodeRetained(blob);
      remember({ ...source, width: tile.naturalWidth, height: tile.naturalHeight }, tile);
    } catch {
      skipped++;
    }
  }
  for (const record of saved.sort((a, b) => a.created - b.created)) {
    if (papers.has(record.id)) continue;
    try {
      const recipe = recipeFor(record.recipe, record.recipe.imageId);
      if (record.id !== (await paperKey(recipe))) throw new Error();
      register({ ...record, recipe });
    } catch {
      skipped++;
    }
  }
  return skipped
    ? ['Some personal pictures or papers could not be read. Bring in their saved paper files to restore them.']
    : [];
}

let loading: Promise<string[]> | undefined;
/** Call before parsing saves. Refresh after an edit in another window or the
 * Refold frame. An unavailable store must never block the original wardrobe. */
export function loadPersonalPapers(force = false): Promise<string[]> {
  if (force || !loading) loading = hydrate().catch(() => [unavailable]);
  return loading;
}
