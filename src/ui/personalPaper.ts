import type { BoardItem } from '../board/model';
import type { Construction } from '../fold/construction';
import type { PaperDesign } from '../papers/types';
import {
  type PersonalImage,
  type PersonalRecipe,
  defaultPersonalRecipe,
  exportPersonalPaper,
  importPaperImage,
  listPersonalImages,
  listPersonalPapers,
  makePersonalPaper,
  personalRecipe,
  removeUnusedImage,
  savePersonalPaper,
} from '../papers/personal';
import { hiddenVeil, sheetMap } from '../papers/landing';
import { drawFinished, finishedState, paperFaces } from '../render/flatPreview';
import { atelierImages, atelierSamples } from '../../studies/atelier/papers';
import { paperProjection } from './paperProjection';
import './personalPaper.css';

export interface PersonalPaperOptions {
  item?: BoardItem;
  design?: string;
  paperId?: string;
  turns?: number;
  position?: { x: number; y: number };
  sideCm?: number;
  title?: string;
  construction?: Construction;
  angle?: number;
  /** Render into the provided 1200 × 900 canvas without committing an edit. */
  preview?: (paper: PaperDesign, canvas: HTMLCanvasElement) => void;
  apply: (paper: PaperDesign) => void | Promise<void>;
  close?: () => void;
}

const markup = `
<div class="pc-row pc-title">
  <h2 id="pc-papers-title">My papers</h2><span data-pc="piece"></span>
  <button class="pc-bare" data-pc="cancel">Cancel</button>
</div>
<div class="pc-body">
  <div class="pc-left">
    <div class="pc-row pc-view"><span class="pc-cap">Fitting proof</span>
      <div class="pc-tabs" role="group" aria-label="Preview">
        <button data-pc="scene">Scene</button><button data-pc="closeup">Piece</button>
      </div>
    </div>
    <canvas class="pc-scene" data-pc="preview" width="1200" height="900" aria-label="Preview of the selected paper"></canvas>
    <p class="pc-help pc-muted" data-pc="help"></p>
  </div>
  <div class="pc-right">
    <div class="pc-row"><span class="pc-cap">Prints</span><span class="pc-name" data-pc="print"></span></div>
    <div class="pc-tray" role="group" aria-label="Starter prints" data-pc="starter"></div>
    <input type="file" hidden accept="image/png,image/jpeg,image/webp,.json" data-pc="file">
    <button data-pc="import" class="pc-import">+ &nbsp; Bring your own print</button>
    <p class="pc-muted pc-files">Choose or drop a PNG, JPEG, WebP, Pattern Lab tile or saved paper. Imports stay in this browser.</p>
    <div data-pc="originals">
      <div class="pc-row pc-head"><span class="pc-cap">My images</span><button class="pc-bare" data-pc="discard">Remove image</button></div>
      <div class="pc-tray" role="group" aria-label="Imported images" data-pc="images"></div>
    </div>
    <div data-pc="saved">
      <div class="pc-row pc-head"><span class="pc-cap">My saved papers</span></div>
      <div class="pc-tray" role="group" aria-label="Saved papers" data-pc="papers"></div>
    </div>
    <div class="pc-row pc-head"><span class="pc-cap">Position the print</span><button class="pc-bare" data-pc="reset">Reset print</button></div>
    <div class="pc-position">
      <canvas width="512" height="512" data-pc="sheet" tabindex="0" class="pc-sheet pc-drag"
        aria-label="Unfolded paper. Drag or use arrow keys to move the artwork."></canvas>
      <div class="pc-control">
        <select aria-label="Print layout" data-pc="style"><option value="tile">Repeat</option><option value="single">Single motif</option></select>
        <label class="pc-row">Scale <output data-pc="size"></output><input type="range" aria-label="Print scale" data-pc="scale" min="0" max="1000"></label>
        <label class="pc-row">Angle <output data-pc="angle"></output><input type="range" aria-label="Print angle" data-pc="turn" min="-180" max="180"></label>
        <div class="pc-row pc-actions"><button data-pc="quarter">Turn 90°</button><button data-pc="centre">Centre</button></div>
      </div>
    </div>
    <div class="pc-row"><label class="pc-veil"><input type="checkbox" checked data-pc="veil">Dim what the fold hides</label>
      <button data-pc="fit" class="pc-bare" title="Fit the motif inside a visible fold">Fit motif</button></div>
    <div class="pc-row pc-colours">
      <label class="pc-well">Ground <input type="color" data-pc="ground"></label>
      <div class="pc-palette" role="group" aria-label="Reverse colours">
        <label class="pc-well">Reverse <input type="color" data-pc="reverse"></label>
      </div>
    </div>
    <div class="pc-keep">
      <input type="text" data-pc="name" maxlength="60" aria-label="Paper name" placeholder="Name your paper">
      <button data-pc="save">Save paper</button>
    </div>
  </div>
</div>
<div class="pc-row pc-foot">
  <p class="pc-muted pc-status" role="status" data-pc="notice"></p>
  <button class="pc-bare" data-pc="export">Export paper</button>
  <button class="pc-apply" data-pc="apply">Apply paper</button>
</div>`;

const reverseColours = [
  ['Honey', '#f0d8a4'],
  ['Rice', '#f5eddb'],
  ['Poppy', '#d25b36'],
  ['Mulberry', '#713348'],
  ['Peacock', '#143f49'],
];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const angle = (n: number) => (((n % 360) + 540) % 360) - 180;
const info = 'Apply keeps custom papers in this browser. Export lets you use them on another device.';

function flatProof(construction: Construction, rotation: number) {
  const state = finishedState(construction),
    subject = { state, angle: rotation };
  const mask = hiddenVeil(subject),
    { n, lit } = sheetMap(subject);
  const folded = document.createElement('canvas');
  folded.width = folded.height = 720;
  // Find an area of front print in the folded piece for a first placement.
  let best = 0,
    centre = 0;
  const squares = new Uint16Array(lit.length);
  for (let k = 0; k < lit.length; k++) {
    if (!lit[k]) continue;
    squares[k] = 1 + (k < n || k % n === 0 ? 0 : Math.min(squares[k - n - 1], squares[k - 1], squares[k - n]));
    if (squares[k] > best) {
      best = squares[k];
      centre = k;
    }
  }
  return {
    mask,
    printed: best > 0,
    landing: best
      ? {
          x: ((centre % n) + 1 - best / 2) / n,
          y: (Math.floor(centre / n) + 1 - best / 2) / n,
          scale: clamp((0.92 * best) / n, 0.02, 1),
          turn: 0,
        }
      : undefined,
    draw(paper: PaperDesign, target: HTMLCanvasElement) {
      const g = target.getContext('2d')!;
      g.fillStyle = '#e7e6d9';
      g.fillRect(0, 0, target.width, target.height);
      const c = folded.getContext('2d')!;
      c.clearRect(0, 0, 720, 720);
      drawFinished(c, state, paperFaces(paper, 0, undefined, 768), 0, { angle: rotation, shadow: true });
      g.drawImage(folded, (target.width - target.height) / 2, 0, target.height, target.height);
    },
  };
}

export function openPersonalPaper(options: PersonalPaperOptions): void {
  if (document.querySelector('dialog.pc-papers[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby', 'pc-papers-title');
  dialog.className = 'pc-papers';
  dialog.innerHTML = markup;
  const el = <T extends HTMLElement = HTMLElement>(key: string) =>
    dialog.querySelector<T>('[data-pc="' + key + '"]')!;
  const input = (key: string) => el<HTMLInputElement>(key);
  const btn = (key: string) => el<HTMLButtonElement>(key);
  const sheet = el<HTMLCanvasElement>('sheet'),
    view = el<HTMLCanvasElement>('preview'),
    notice = el('notice');
  const { item, construction, preview } = options;
  const size = options.sideCm ?? item?.paperSize?.sideCm ?? 20;
  const projection = item && paperProjection(item);
  const proof = projection ?? (construction && flatProof(construction, options.angle ?? 0));
  const pieceName = item?.title.split(' · ')[0] ?? options.title ?? options.design ?? 'Paper';
  el('piece').textContent = pieceName + ' · ' + size + ' cm square';
  el('scene').parentElement!.hidden = !proof || !preview;
  input('veil').parentElement!.hidden = !proof;
  const samples = atelierImages();
  const face = item?.snapshot.materials.find((m) => m.paper?.side === 'front')?.paper;
  const initialId = options.paperId ?? face?.id;
  let recipe: PersonalRecipe,
    initial: PersonalRecipe,
    choice: string,
    onStage = !!preview;
  let busy = false,
    raf = 0,
    scheduled = 0,
    confirmed = '',
    painted = false;
  function message(value: string, error = false) {
    notice.setAttribute('role', error ? 'alert' : 'status');
    notice.textContent = value;
  }
  function sampleRecipe(i: number): PersonalRecipe {
    const sample = samples[i];
    return {
      imageId: sample.id,
      name: sample.name,
      style: sample.single ? 'single' : 'tile',
      x: sample.x,
      y: sample.y,
      scale: sample.scale,
      turn: sample.turn,
      reverse: sample.reverse,
      ground: sample.ground,
    };
  }
  function fit(t: PersonalRecipe) {
    if (t.style === 'single' && proof?.landing) Object.assign(t, proof.landing);
    else Object.assign(t, { x: 0.5, y: 0.5, turn: 0, scale: t.style === 'tile' ? 0.36 : 0.7 });
  }
  function sample(t: PersonalRecipe) {
    return samples.find((x) => x.id === t.imageId);
  }
  function design() {
    const image = sample(recipe);
    const source = image && {
      id: image.id,
      name: image.name,
      pixel: false,
      ratio: 1,
      single: image.single,
      tile: image.canvas,
      width: image.canvas.width,
      height: image.canvas.height,
    };
    return makePersonalPaper(recipe, undefined, source);
  }
  function drawSheet() {
    const g = sheet.getContext('2d')!;
    g.clearRect(0, 0, 512, 512);
    design().drawFront(g, 512);
    if (proof && input('veil').checked) g.drawImage(proof.mask, 0, 0, 512, 512);
  }
  function show() {
    if (!dialog.open) return;
    const paper = design();
    if (onStage && preview) {
      try {
        preview(paper, view);
      } catch {
        onStage = false;
        setupView();
        message('The scene preview is unavailable. Check the piece here.', true);
      }
    }
    if (!onStage) {
      if (proof) proof.draw(paper, view);
      else {
        const g = view.getContext('2d')!;
        g.fillStyle = '#e7e6d9';
        g.fillRect(0, 0, 1200, 900);
        g.save();
        g.translate(210, 60);
        paper.drawFront(g, 780);
        g.restore();
      }
    }
  }
  function renderProof() {
    show();
    painted = true;
    view.setAttribute('aria-busy', 'false');
  }
  function setupView() {
    btn('scene').setAttribute('aria-pressed', String(onStage));
    btn('closeup').setAttribute('aria-pressed', String(!onStage));
    const draggable = !onStage && !!projection?.printed;
    view.classList.toggle('pc-drag', draggable);
    el('help').textContent =
      proof && !proof.printed
        ? 'This piece faces out with the reverse. Try another backing colour.'
        : draggable
          ? 'Drag the print on the folded piece or on the square. The lighter areas of the square face out.'
          : proof
            ? 'Drag the print on the square. The lighter areas face out on this piece before other layers cover it.'
            : 'Drag the print on the square to place it.';
    view.setAttribute('aria-label', pieceName + ' · ' + (onStage ? 'scene preview' : 'paper preview'));
  }
  function redraw() {
    if (raf || !dialog.open) return;
    view.setAttribute('aria-busy', 'true');
    raf = requestAnimationFrame(() => {
      raf = 0;
      drawSheet();
      window.clearTimeout(scheduled);
      if (onStage && painted) scheduled = window.setTimeout(renderProof, 125);
      else renderProof();
    });
  }
  function controls() {
    const t = recipe;
    el<HTMLSelectElement>('style').value = t.style;
    btn('fit').hidden = t.style !== 'single' || !proof?.landing;
    input('scale').value = String((Math.log(t.scale / 0.02) / Math.log(200)) * 1000);
    el('size').textContent = Number((size * t.scale).toFixed(2)) + ' cm';
    input('scale').setAttribute('aria-valuetext', el('size').textContent!);
    input('turn').value = String(angle(t.turn));
    el('angle').textContent = angle(t.turn).toFixed(0) + '°';
    input('ground').value = t.ground;
    input('reverse').value = t.reverse;
    for (const b of dialog.querySelectorAll<HTMLButtonElement>('[data-ink]'))
      b.setAttribute('aria-pressed', String(b.dataset.ink === t.reverse));
    el('print').textContent = t.name;
  }
  function highlight() {
    for (const b of dialog.querySelectorAll<HTMLButtonElement>('[data-stock]'))
      b.setAttribute('aria-pressed', String(b.dataset.stock === choice));
    el('discard').hidden =
      !!sample(recipe) || listPersonalPapers().some((p) => personalRecipe(p.id)?.imageId === recipe.imageId);
    confirmed = '';
    el('discard').textContent = 'Remove image';
  }
  function select(t: PersonalRecipe, id: string) {
    recipe = { ...t };
    initial = { ...t };
    choice = id;
    input('name').value = t.name;
    controls();
    highlight();
    redraw();
    message(info);
  }
  function chooseImage(image: PersonalImage) {
    const t = defaultPersonalRecipe(image);
    if (t.style === 'single') fit(t);
    select(t, image.id);
  }
  function chooseSample(i: number) {
    const t = sampleRecipe(i);
    if (t.style === 'single') fit(t);
    select(t, t.imageId);
  }
  function swatch(
    tray: string,
    id: string,
    name: string,
    paint: (g: CanvasRenderingContext2D) => void,
    pick: () => void,
  ) {
    const button = document.createElement('button'),
      icon = document.createElement('canvas');
    button.title = name;
    button.setAttribute('aria-label', name);
    button.dataset.stock = id;
    icon.width = icon.height = 128;
    paint(icon.getContext('2d')!);
    button.append(icon);
    button.onclick = pick;
    el(tray).append(button);
  }
  samples.forEach((s, i) =>
    swatch(
      'starter',
      s.id,
      s.name,
      (g) => g.drawImage(s.canvas, 0, 0, 128, 128),
      () => chooseSample(i),
    ),
  );
  function trays() {
    const saved = listPersonalPapers(),
      originals = listPersonalImages();
    el('images').replaceChildren();
    el('papers').replaceChildren();
    el('saved').hidden = !saved.length;
    const used = new Set(saved.map((p) => personalRecipe(p.id)?.imageId));
    // Every saved recipe is editable and carries its source. Keep only
    // unfiled images in the separate row to avoid duplicating each print.
    const unsaved = originals.filter((i) => !used.has(i.id));
    el('originals').hidden = !unsaved.length;
    for (const i of unsaved)
      swatch(
        'images',
        i.id,
        i.name,
        (g) => {
          const w = 128 * Math.min(1, i.ratio),
            h = 128 / Math.max(1, i.ratio);
          g.drawImage(i.tile, (128 - w) / 2, (128 - h) / 2, w, h);
        },
        () => chooseImage(i),
      );
    for (const p of saved)
      swatch(
        'papers',
        p.id,
        p.name,
        (g) => p.drawFront(g, 128),
        () => {
          const t = personalRecipe(p.id);
          if (t) select(t, p.id);
        },
      );
  }
  function run(op: () => Promise<void>) {
    if (busy) return;
    busy = true;
    dialog.setAttribute('aria-busy', 'true');
    for (const key of ['apply', 'save', 'export', 'cancel']) btn(key).disabled = true;
    dialog.querySelector<HTMLElement>('.pc-body')!.inert = true;
    void op()
      .catch((e: unknown) =>
        message(e instanceof Error ? e.message : 'Could not finish that step. Please try again.', true),
      )
      .finally(() => {
        busy = false;
        dialog.removeAttribute('aria-busy');
        for (const key of ['apply', 'save', 'export', 'cancel']) btn(key).disabled = false;
        dialog.querySelector<HTMLElement>('.pc-body')!.inert = false;
      });
  }
  async function load(file: File) {
    message('Reading the print…');
    const image = await importPaperImage(file);
    if (image.recipe) {
      const p = await savePersonalPaper(image.recipe);
      trays();
      select(personalRecipe(p.id)!, p.id);
      message('Saved paper imported. Apply it here or keep it for later.');
    } else {
      trays();
      chooseImage(image);
      message('Image kept locally. Adjust the print, then save or apply it.');
    }
  }
  async function keep(applying = false) {
    const name = input('name').value.trim();
    if (!name || /[<>\u0000-\u001f]/.test(name))
      throw new Error('Please enter a paper name without angle brackets.');
    const sampleIndex = samples.findIndex((i) => i.id === recipe.imageId);
    if (
      applying &&
      sampleIndex >= 0 &&
      name === recipe.name &&
      JSON.stringify(recipe) === JSON.stringify(sampleRecipe(sampleIndex))
    )
      return atelierSamples[sampleIndex];
    const t = { ...recipe, name };
    const image = sample(t);
    if (image) {
      const bytes = await new Promise<Blob>((resolve, reject) =>
        image.canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Unable to copy this print.')))),
      );
      const imported = await importPaperImage(new File([bytes], image.name + '.png', { type: 'image/png' }));
      t.imageId = imported.id;
    }
    const paper = await savePersonalPaper(t);
    trays();
    select(personalRecipe(paper.id)!, paper.id);
    message('Saved in My papers on this browser.');
    return paper;
  }
  btn('save').onclick = () =>
    run(async () => {
      await keep();
    });
  btn('apply').onclick = () =>
    run(async () => {
      const p = await keep(true);
      await options.apply(p);
      dialog.close();
    });
  btn('export').onclick = () =>
    run(async () => {
      const p = await keep(),
        blob = await exportPersonalPaper(p.id),
        link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.download = (p.name.replace(/[^\p{L}\p{N}-]+/gu, '-') || 'print') + '.paper.json';
      link.href = url;
      dialog.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      message('Saved here. Open the exported JSON with Bring your own print on another device.');
    });
  btn('discard').onclick = () => {
    if (confirmed !== recipe.imageId) {
      confirmed = recipe.imageId;
      btn('discard').textContent = 'Confirm removal';
      return;
    }
    run(async () => {
      await removeUnusedImage(recipe.imageId);
      trays();
      chooseSample(0);
      message('Unused image removed.');
    });
  };
  btn('import').onclick = () => input('file').click();
  input('file').onchange = () => {
    const f = input('file').files?.[0];
    input('file').value = '';
    if (f) run(() => load(f));
  };
  dialog.ondragover = (e) => {
    e.preventDefault();
    dialog.classList.add('pc-over');
  };
  dialog.ondragleave = () => dialog.classList.remove('pc-over');
  dialog.ondrop = (e) => {
    e.preventDefault();
    dialog.classList.remove('pc-over');
    const f = e.dataTransfer?.files[0];
    if (f) run(() => load(f));
  };
  btn('cancel').onclick = () => dialog.close();
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault();
  };
  dialog.onkeydown = (e) => e.stopPropagation();
  dialog.onclose = () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(scheduled);
    dialog.remove();
    options.close?.();
  };
  btn('scene').onclick = () => {
    onStage = true;
    setupView();
    redraw();
  };
  btn('closeup').onclick = () => {
    onStage = false;
    setupView();
    redraw();
  };
  btn('reset').onclick = () => select(initial, choice);
  function edit(update: Partial<PersonalRecipe>) {
    Object.assign(recipe, update);
    controls();
    redraw();
  }
  el('style').onchange = () => {
    recipe.style = el<HTMLSelectElement>('style').value === 'tile' ? 'tile' : 'single';
    fit(recipe);
    edit({});
  };
  input('scale').oninput = () => edit({ scale: 0.02 * 200 ** (Number(input('scale').value) / 1000) });
  input('turn').oninput = () => edit({ turn: Number(input('turn').value) });
  input('ground').oninput = () => edit({ ground: input('ground').value });
  input('reverse').oninput = () => edit({ reverse: input('reverse').value });
  btn('quarter').onclick = () => edit({ turn: angle(recipe.turn + 90) });
  btn('centre').onclick = () => edit({ x: 0.5, y: 0.5 });
  btn('fit').onclick = () => {
    fit(recipe);
    edit({});
  };
  input('veil').onchange = drawSheet;
  for (const [name, color] of reverseColours) {
    const b = document.createElement('button');
    b.title = name;
    b.dataset.ink = color;
    b.setAttribute('aria-label', name + ' reverse');
    b.style.backgroundColor = color;
    b.onclick = () => edit({ reverse: color });
    dialog.querySelector('.pc-palette')!.append(b);
  }
  const place = (x: number, y: number) => edit({ x: clamp(x, -1, 2), y: clamp(y, -1, 2) });
  sheet.onkeydown = (e) => {
    const d: Record<string, number[]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    };
    if (!Object.hasOwn(d, e.key)) return;
    e.preventDefault();
    const inc = e.shiftKey ? 0.04 : 0.005;
    place(recipe.x + d[e.key][0] * inc, recipe.y + d[e.key][1] * inc);
  };
  for (const canvas of [sheet, view]) {
    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    };
    type Transform = (dx: number, dy: number) => { x: number; y: number };
    let drag:
      | { id: number; prev: { x: number; y: number }; origin: { x: number; y: number }; transform: Transform }
      | undefined;
    canvas.onpointerdown = (e) => {
      if (busy || e.button !== 0 || drag) return;
      const p = point(e);
      const transform =
        canvas === sheet ? (x: number, y: number) => ({ x, y }) : !onStage && projection?.drag(p.x, p.y);
      if (!transform) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, prev: p, origin: { x: recipe.x, y: recipe.y }, transform };
      e.preventDefault();
    };
    canvas.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const p = point(e),
        delta = drag.transform(p.x - drag.prev.x, p.y - drag.prev.y);
      place(drag.origin.x + delta.x, drag.origin.y + delta.y);
    };
    canvas.onpointercancel = (e) => {
      if (drag?.id === e.pointerId) {
        edit(drag.origin);
        drag = undefined;
      }
    };
    canvas.onpointerup = canvas.onlostpointercapture = () => {
      drag = undefined;
    };
  }
  trays();
  const saved = initialId && personalRecipe(initialId);
  const stock = samples.findIndex((i) => i.id === initialId);
  if (initialId && (saved || stock >= 0)) {
    // The folding table can turn a paper and slide its ink independently
    // of this editor. Bake the extra placement into its editable copy.
    const t = saved || sampleRecipe(stock);
    const turn = (options.turns ?? face?.turns ?? 0) * 90;
    const pos = options.position ?? face?.position;
    if (turn || pos?.x || pos?.y) {
      const radians = (turn * Math.PI) / 180,
        cos = Math.cos(radians),
        sin = Math.sin(radians);
      const x = t.x - 0.5,
        y = t.y - 0.5;
      t.x = clamp(0.5 + cos * x - sin * y + (pos?.x ?? 0), -1, 2);
      t.y = clamp(0.5 + sin * x + cos * y - (pos?.y ?? 0), -1, 2);
      t.turn = angle(t.turn + turn);
    }
    select(t, initialId);
  } else chooseSample(0);
  setupView();
  document.body.append(dialog);
  dialog.showModal();
  redraw();
}
