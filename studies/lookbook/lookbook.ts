import '../atelier/type.css';
import './lookbook.css';
import { appLink } from '../../src/app/links';
import type { Arrangement } from '../plum-stage/units';
import { listLooks, readLook, removeLook, saveLook, type Card, type Page } from './album';
import { png, printSpread } from './spread';

interface LookbookSource {
  saveKey: string;
  title: string;
  parts: readonly string[];
  snapshot(): { canvas: HTMLCanvasElement; arrangement: Arrangement };
  /** The scene owns deserialization, validation, Undo and saving. */
  restore(raw: string): string | undefined;
}
interface OpenPage {
  card: Card;
  page: Page;
}
const localPath = (path: string) => appLink('studies/' + path, '../../');
const stagePath = /\/studies\/([a-z0-9-]+)(?:\/index\.html|\/)?$/;
const dateLabel = (time: number) =>
  new Date(time).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

async function capture(source: LookbookSource): Promise<OpenPage> {
  const { canvas, arrangement } = source.snapshot();
  const raw = JSON.stringify(arrangement);
  const pieces = arrangement.items.flatMap((item, index) =>
    arrangement.worn[source.parts[index]] ? [{ name: item.title, size: item.paperSize?.sideCm }] : [],
  );
  const thumbnail = document.createElement('canvas');
  thumbnail.width = 306;
  thumbnail.height = Math.round((canvas.height * 306) / canvas.width);
  thumbnail.getContext('2d')!.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height);
  const [photo, thumb] = await Promise.all([png(canvas), png(thumbnail)]);
  return {
    card: {
      id: 0,
      thumbnail: thumb,
      name: source.title,
      title: source.title,
      pieces,
      created: Date.now(),
      scene: location.pathname.match(stagePath)?.[1] ?? '',
      saveKey: source.saveKey,
    },
    page: { photo, raw },
  };
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}
function momentQuery(key: string) {
  const id = { 'paper-couture:moon-garden:1': 7, 'paper-couture:evening:1': 6, 'paper-couture:lantern:1': 4, 'paper-couture:plum-rail:1': 2 }[key];
  return id ? 'lighting=on&moment=' + id + '&' : '';
}
function link(text: string, path: string, cls = 'lb-link') {
  const a = el('a', cls, text);
  a.href = localPath(path);
  return a;
}
function button(text: string, onClick: () => void, cls = '') {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = onClick;
  return b;
}
function download(blob: Blob, label: string) {
  const a = el('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download =
    (label
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .slice(0, 72) || 'Paper-Couture') + '.png';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function validCard(card: Card) {
  return (
    !!card &&
    Number.isSafeInteger(card.id) &&
    card.id > 0 &&
    typeof card.name === 'string' &&
    typeof card.title === 'string' &&
    typeof card.scene === 'string' &&
    typeof card.saveKey === 'string' &&
    card.thumbnail instanceof Blob &&
    Array.isArray(card.pieces) &&
    card.pieces.every((p) => typeof p?.name === 'string' && (!p.size || Number.isFinite(p.size)))
  );
}

/** Shared by the standalone gallery and the scene dialog. Opening a saved
 * page is read-only until the player chooses Restore look inside its scene. */
export async function showLookbook(root: HTMLElement, source?: LookbookSource, wanted?: number) {
  const dialog = root instanceof HTMLDialogElement ? root : undefined;
  const top = el('div', 'lb-top');
  const heading = el(dialog ? 'h2' : 'h1', 'lb-title', 'My lookbook');
  heading.id = 'lb-title';
  const nav = el('div', 'lb-links');
  if (dialog)
    nav.append(
      link('Full gallery ↗', 'lookbook/index.html'),
      button('Close', () => dialog.close(), 'lb-close'),
    );
  else nav.append(link('← Editable dioramas', 'index.html#editable-title'));
  top.append(heading, nav);
  const status = el('p', 'lb-status');
  status.setAttribute('role', 'status');
  const feature = el('div', 'lb-feature');
  const shelf = el('div', 'lb-shelf');
  const total = el('h2', 'lb-heading');
  shelf.setAttribute('role', 'group');
  shelf.setAttribute('aria-label', 'Choose a look');
  const note = el(
    'p',
    'lb-note',
    'Saved in this browser. Download a PNG to keep a copy of a photograph outside the workshop.',
  );
  root.append(top, status, feature, total, shelf, note);
  status.textContent = 'Opening the lookbook…';
  let cards: Card[] = [],
    current: OpenPage | undefined,
    spread: OpenPage | undefined;
  let draft: OpenPage | undefined;
  let busy = false,
    writable = true;
  let proposed = '';
  const urls: string[] = [];
  const revoke = () => {
    for (const url of urls.splice(0)) URL.revokeObjectURL(url);
  };
  dialog?.addEventListener('close', revoke, { once: true });
  function picture(blob: Blob, alt: string) {
    const image = el('img');
    const url = URL.createObjectURL(blob);
    urls.push(url);
    image.src = url;
    image.alt = alt;
    image.onerror = () => {
      if (image.isConnected) status.textContent = 'This photograph could not be read.';
    };
    return image;
  }
  async function work(fn: () => Promise<void>, error: string) {
    if (busy) return;
    busy = true;
    root.setAttribute('aria-busy', 'true');
    try {
      await fn();
    } catch {
      status.textContent = error;
    } finally {
      busy = false;
      root.removeAttribute('aria-busy');
    }
  }
  async function load(card: Card) {
    if (card.id === 0) return draft;
    const page = await readLook(card.id);
    if (!page || !(page.photo instanceof Blob) || typeof page.raw !== 'string') return;
    return { card, page };
  }
  function choose(card: Card, compare = false) {
    void work(async () => {
      const selected = await load(card);
      if (!selected) {
        status.textContent = 'This page is unavailable. Reopen the lookbook to see the latest collection.';
        return;
      }
      if (compare) spread = selected;
      else {
        current = selected;
        spread = undefined;
      }
      render('', true);
    }, 'Could not read this page. Your scene has stayed as it was.');
  }
  function saveForm(controls: HTMLElement, look: OpenPage) {
    const form = el('form', 'lb-form');
    const label = el('label', 'lb-label', 'Name this look');
    label.htmlFor = 'lb-name';
    const input = el('input');
    input.id = label.htmlFor;
    input.placeholder = look.card.title;
    input.maxLength = 68;
    input.value = proposed;
    input.addEventListener('input', () => {
      proposed = input.value;
    });
    const save = el('button', 'lb-primary', 'Save look');
    save.disabled = !writable;
    save.type = 'submit';
    form.append(label, input, save);
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!writable || busy) return;
      const { id: _id, ...next } = look.card;
      next.name = input.value.trim() || look.card.title;
      next.created = Date.now();
      void work(async () => {
        const id = await saveLook(next, look.page);
        current = { card: { id, ...next }, page: look.page };
        cards.unshift(current.card);
        proposed = '';
        render('Saved to your lookbook.', true);
      }, 'Could not save this look. Check browser storage or download the PNG.');
    };
    controls.append(
      form,
      el('p', 'lb-explain', 'Keep this photograph with the clothes, folds and positions in the scene.'),
    );
  }
  function recall(controls: HTMLElement, look: OpenPage) {
    if (source?.saveKey === look.card.saveKey) {
      controls.append(
        button(
          'Restore look',
          () => {
            if (busy) return;
            try {
              const issue = source.restore(look.page.raw);
              if (issue) status.textContent = issue;
              else dialog?.close();
            } catch {
              status.textContent = 'This scene could not open the saved look. The photograph is still available.';
            }
          },
          'lb-primary',
        ),
        el('p', 'lb-explain', 'Return to these clothes and positions. Undo brings back the previous arrangement.'),
      );
    } else if (/^[a-z0-9-]+$/.test(look.card.scene)) {
      controls.append(
        link('Review in scene →', look.card.scene + '/index.html?' + momentQuery(look.card.saveKey) + 'look=' + look.card.id, 'lb-primary'),
        el(
          'p',
          'lb-explain',
          'Open its scene to review the outfit. The scene stays as you left it until you choose Restore look.',
        ),
      );
    }
  }
  function remove(controls: HTMLElement, look: OpenPage) {
    const box = el('div', 'lb-remove');
    const trigger = button(
      'Remove from lookbook',
      () => {
        const keep = button('Keep', () => {
          box.replaceChildren(trigger);
          trigger.focus();
        });
        box.replaceChildren(
          el('p', '', 'Remove this photograph and its saved outfit? Your scene and papers stay as they are.'),
          keep,
          button(
            'Remove look',
            () => {
              void work(async () => {
                await removeLook(look.card.id);
                cards = cards.filter((c) => c.id !== look.card.id);
                current = draft ?? (cards.length ? await load(cards[0]) : undefined);
                render('Removed from your lookbook.', true);
              }, 'Could not update your lookbook. Reopen it to see the latest pages.');
            },
            'lb-danger',
          ),
        );
        keep.focus();
      },
      'lb-link',
    );
    box.append(trigger);
    controls.append(box);
  }
  function single(look: OpenPage) {
    const { card, page } = look;
    const side = el('div', 'lb-side');
    side.append(
      el('p', 'lb-label', card.id ? dateLabel(card.created) : 'Current scene'),
      el('h3', 'lb-name', card.name),
    );
    if (card.name !== card.title) side.append(el('p', 'lb-scene', card.title));
    if (!card.id && writable) saveForm(side, look);
    else if (!card.id) side.append(el('p', 'lb-explain', 'You can still download this photograph as a PNG.'));
    else recall(side, look);
    const list = el('ul', 'lb-pieces');
    list.setAttribute('aria-label', 'Worn and held pieces');
    for (const piece of card.pieces) {
      const item = el('li');
      item.append(el('span', '', piece.name), el('span', '', piece.size ? piece.size + ' cm' : ''));
      list.append(item);
    }
    if (list.childElementCount) side.append(list);
    side.append(button('Download PNG', () => download(page.photo, card.id ? card.name : proposed || card.title)));
    if (card.id) remove(side, look);
    const frame = el('div', 'lb-print');
    frame.append(picture(page.photo, card.name + ' · ' + card.title));
    feature.append(frame, side);
  }
  function pair(left: OpenPage, right: OpenPage) {
    const pages = [left, right].map((look) => {
      const frame = el('figure', 'lb-print');
      const photo = picture(look.page.photo, look.card.title);
      frame.append(photo, el('figcaption', '', look.card.name));
      feature.append(frame);
      return { card: look.card, photo };
    });
    const controls = el('div', 'lb-pair-actions');
    controls.append(
      button('Back to one look', () => {
        spread = undefined;
        render('', true);
      }),
      button(
        'Download spread',
        () => {
          void work(
            async () => download(await printSpread(pages), 'Paper-Couture-spread'),
            'Could not make the spread. Try downloading one photograph at a time.',
          );
        },
        'lb-primary',
      ),
    );
    feature.append(controls);
  }
  function render(message = '', focus = false) {
    if (!root.isConnected) return;
    revoke();
    status.textContent = message;
    feature.replaceChildren();
    feature.classList.toggle('lb-pair', !!spread);
    if (current && spread) pair(current, spread);
    else if (current) single(current);
    else if (writable && !cards.length) {
      const empty = document.querySelector<HTMLTemplateElement>('#lb-empty');
      if (empty) {
        feature.append(empty.content.cloneNode(true));
        for (const a of feature.querySelectorAll<HTMLAnchorElement>('[data-lb-scene]'))
          a.href = localPath(a.dataset.lbScene + '/index.html');
      }
    }
    total.textContent = cards.length === 1 ? '1 saved look' : cards.length + ' saved looks';
    total.hidden = !cards.length;
    shelf.replaceChildren();
    if (cards.length) {
      const choices = draft ? [draft.card, ...cards] : cards;
      for (const card of choices) {
        const entry = el('div', 'lb-tile');
        const select = button('', () => choose(card), 'lb-select');
        select.setAttribute('aria-pressed', String(card.id === current?.card.id || card.id === spread?.card.id));
        select.append(picture(card.thumbnail, ''), el('span', '', card.id ? card.name : 'Current scene'));
        entry.append(select);
        if (current && card.id !== current.card.id && card.id !== spread?.card.id) {
          const compare = button('Compare', () => choose(card, true), 'lb-link');
          compare.setAttribute('aria-label', 'Compare with ' + (card.id ? card.name : 'current scene'));
          entry.append(compare);
        }
        shelf.append(entry);
      }
    }
    if (focus) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      if (dialog) dialog.scrollTop = 0;
      else window.scrollTo(0, 0);
    }
  }
  const results = await Promise.allSettled([listLooks(), source ? capture(source) : undefined] as const);
  const notes: string[] = [];
  if (results[0].status === 'fulfilled') {
    cards = results[0].value.filter(validCard).reverse();
    if (cards.length !== results[0].value.length)
      notes.push('Some entries could not be read and have been left untouched.');
  } else {
    writable = false;
    note.textContent =
      'In an editable diorama, choose Lookbook and Download PNG to keep a photograph without saving a look.';
    notes.push('This browser could not open the lookbook. Check site storage.');
  }
  if (results[1].status === 'fulfilled') draft = results[1].value;
  else notes.push('Could not capture the current picture. Return to the scene and try again.');
  const saved = wanted ? cards.find((card) => card.id === wanted && card.saveKey === source?.saveKey) : undefined;
  if (wanted && !saved)
    notes.push('This look is unavailable in this scene. Your current arrangement is unchanged.');
  current = draft;
  if (saved || (!draft && cards.length)) {
    try {
      const loaded = await load(saved ?? cards[0]);
      if (!loaded) throw new Error();
      current = loaded;
    } catch {
      notes.push('This page could not be opened.');
    }
  }
  render(notes.join(' '));
}

export function installLookbook(button: HTMLButtonElement, source: LookbookSource) {
  function open(wanted?: number) {
    const dialog = el('dialog', 'pc-lookbook');
    dialog.setAttribute('aria-labelledby', 'lb-title');
    document.body.append(dialog);
    dialog.onclose = () => dialog.remove();
    void showLookbook(dialog, source, wanted);
    dialog.showModal();
  }
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.onclick = () => open();
  const url = new URL(location.href);
  const requested = Number(url.searchParams.get('look'));
  if (Number.isSafeInteger(requested) && requested > 0) {
    url.searchParams.delete('look');
    history.replaceState(history.state, '', url);
    open(requested);
  }
}
