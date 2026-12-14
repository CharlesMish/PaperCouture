import { pairCandidate, matchedPartner, matchPair } from '../../src/board/pairs';
import type { BoardState } from '../../src/board/model';
import { resizeSnapshot } from '../../src/board/snapshot';
import { openRefoldTable } from '../../src/ui/refoldTable';
import { appLink } from '../../src/app/links';
import { PAPERS, type PaperDesign } from '../../src/papers';
import { loadPersonalPapers } from '../../src/papers/personal';
import { openPersonalPaper } from '../../src/ui/personalPaper';
import { dressWithPaper, registerAtelierPapers } from '../atelier/papers';
import { type Rail, railPoint, nearRail, drawRail, clipHit } from '../atelier/rail';
import { warmth } from '../atmosphere/window';
import { installAtmosphere } from '../atmosphere';
import { installLookbook } from '../lookbook/lookbook';
import '../atelier/type.css';
import { PaperDoll, type StageWardrobe } from './paperDoll';
import { contact } from './paperCards';
import { H, W, UNIT, PARTS, clamp, clampLoose, type Area, type Arrangement, type DollPlace, type Mode, type Part, type Point } from './garments';

/** A scene's own button: its label follows the arrangement, and `apply` edits
 * the arrangement in place and returns the status message. */
export interface StageAction { id: string; label(a: Arrangement): string; apply(a: Arrangement): string }

/** What differs between the paper stage studies. Everything else, including
 * dressing, walking, resize, Refold, Undo, saving and photographs, is shared
 * by this one controller so studies do not keep independent garment editors. */
export interface StageScene {
  /** Optional wardrobe; existing Plum callers retain their original defaults. */
  wardrobe?: StageWardrobe;
  labels?: Record<Part, string>;
  workshopPath?: string;
  primaryPart?: Part;
  primaryAction?: StageAction;
  /** More scene buttons of the same kind, for a study that already uses its
   * primary one (the rain umbrella). Each press is one Undo step. */
  actions?: StageAction[];
  /** Preserve a design's anchor when resize or Refold replaces its capture. */
  replacement?(old: Arrangement['items'][number], next: Arrangement['items'][number], reason: 'resize' | 'refold'): Arrangement['items'][number];
  /** Reject an edit without changing the arrangement or its save. */
  validate?(a: Arrangement, paper: PaperDoll): string | undefined;
  /** Read-only inspection object exposed on `window` for the browser checks. */
  hook: string;
  saveKey: string;
  photoName: string;
  readArrangement(raw: string | null, paper: PaperDoll): Arrangement | undefined;
  opening(): Arrangement;
  projection(a: Arrangement, paper: PaperDoll): { x: number; y: number; scale: number };
  depthTravel(mode: Mode): number;
  /** Bound a proposed walk. `a.doll` is where she stands before this step. */
  walk(a: Arrangement, to: DollPlace, paper: PaperDoll): DollPlace;
  /** Keep her standing legally after her outfit changes; returns a note if she moved. Only a completed garment drag supplies dropped, so snapping can leave keyboard nudges alone. */
  settle?(a: Arrangement, paper: PaperDoll, dropped?: Part): string | undefined;
  /** Scenery and the doll in depth order. A scene may also set a loose piece
   * among its own layers (a garment hung behind furniture) by calling
   * `drawLoose`; pieces it does not place are drawn above it as usual. */
  draw(ctx: CanvasRenderingContext2D, a: Arrangement, drawDoll: () => void, paper: PaperDoll, drawLoose: (part: Part) => void): void;
  /** Optional foreground above loose pieces as well as the doll. */
  foreground?(ctx: CanvasRenderingContext2D, a: Arrangement): void;
  /** A spare can be put away in a dedicated tray, still accessible by name. */
  hiddenLoose?(a: Arrangement, part: Part): boolean;
  rail?: Rail;
  /** Swap the layer coming from a rail with its worn counterpart. */
  exchange?: (a: Arrangement) => Part;
  resetLight?: string;
  windowLight?: boolean;
  lighting?: { value(): string; set(value: unknown): void };
  /** True where drawn scenery stands in front of the doll and takes the press. */
  occludes(p: Point, a: Arrangement, paper: PaperDoll): boolean;
  /** True where scenery drawn over a loose piece the scene placed covers it,
   * so a press there does not pick that piece. */
  coversLoose?(p: Point, a: Arrangement, part: Part, paper: PaperDoll): boolean;
  looseArea: Area;
  laySpots: Record<Part, Point>;
  walks: { id: string; to: DollPlace; message: string }[];
  dollHint(a: Arrangement, paper: PaperDoll): string;
  canvasLabel(a: Arrangement, wearing: string): string;
  inspect?(a: Arrangement, paper: PaperDoll): Record<string, unknown>;
}

const labels: Record<Part, string> = { top: 'Wrap top', skirt: 'Wrap skirt', capelet: 'Capelet' };

export function runStageStudy(scene: StageScene) {
  registerAtelierPapers();
  const ready = loadPersonalPapers().then(() => mountScene(scene));
  return {
    redraw: () => void ready.then(stage => stage.redraw()),
    select: (part: Part) => void ready.then(stage => stage.select(part)),
  };
}

function mountScene(scene: StageScene) {
  const parts = scene.wardrobe?.parts ?? PARTS;
  const names = scene.labels ?? labels;
  const actions = [...(scene.primaryAction ? [scene.primaryAction] : []), ...(scene.actions ?? [])];
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const canvas = $<HTMLCanvasElement>('garden'), ctx = canvas.getContext('2d')!;
  const atmosphere = installAtmosphere(scene.hook, canvas, () => draw());
  const lighting = scene.lighting ?? atmosphere;
  $<HTMLAnchorElement>('back').href = appLink('studies/index.html#editable-title', '../../');
  $<HTMLAnchorElement>('workshop').href = appLink(scene.workshopPath ?? 'index.html?scene=the-first-plum-blossom', '../../');
  const rail=scene.rail;
  const back=$<HTMLAnchorElement>('back');
  if(new URLSearchParams(location.search).has('moment')){
    back.href=appLink('index.html','../../'); back.textContent='← Print collection';
  }
  if(rail) $('instructions').textContent=rail.kind==='shop' ? 'Drag the spare skirt by its fabric. Drop it near the two clips to hang it again, or choose it by name.' : 'Drag the capelet by its paper. Bring its neckline near the brass clip to hang it again.';
  const picker = $<HTMLSelectElement>('selected');
  picker.replaceChildren(new Option('Doll and her outfit', 'doll'), ...parts.map(p => new Option(names[p] ?? p, p)));
  const pairButton = document.createElement('button'); pairButton.id = 'match-pair'; pairButton.type = 'button';
  $('garment-edit').append(pairButton);
  const prints = document.createElement('button');
  prints.id = 'my-papers'; prints.type = 'button'; prints.textContent = 'My papers';
  const hang = document.createElement('button');
  hang.type = 'button';
  hang.id = 'hang';
  hang.textContent = 'Return to the rail';
  if (rail) $('dress').after(hang);
  const album = document.createElement('button');
  album.id = 'lookbook'; album.type = 'button'; album.textContent = 'Lookbook';
  const tray = document.createElement('div'); tray.className = 'atelier-tools';
  const camera = $('photo');
  tray.append(prints, album, camera);
  $('instructions').before(tray);
  const status = $('status'), selected = $<HTMLSelectElement>('selected');
  const clone = (a: Arrangement): Arrangement => structuredClone(a);
  const history: { before: Arrangement; light?: string }[] = [];
  let paper: PaperDoll;
  try { paper = new PaperDoll(scene.wardrobe); } catch {
    status.textContent = 'This study needs WebGL. Please try another browser or return to Paper studies.';
    document.querySelectorAll('button, select').forEach(e => { (e as HTMLButtonElement).disabled = true; });
    throw new Error('Stage paper renderer unavailable');
  }
  function opening(){
    const a=scene.opening();
    if(rail){paper.setItems(a.items);a.loose[rail.part]=railPoint(rail,paper)}
    return a;
  }
  let state = opening(), storageAvailable = true, savedBytes: string | null = null, unreadableSave = false;
  try {
    savedBytes = localStorage.getItem(scene.saveKey);
    const restored = scene.readArrangement(savedBytes, paper); unreadableSave = savedBytes !== null && !restored;
    state = restored ?? state;
  } catch { storageAvailable = false; }
  type Selection = Part | 'doll';
  let drag: { pointer: number; part: Selection; start: Point; before: Arrangement; offset: Point; moving: boolean } | undefined;
  const projection = () => scene.projection(state, paper);

  function dollPoint(p: Point) {
    const t = projection();
    return { x: t.x + p.x * UNIT * t.scale, y: t.y - (p.y - paper.feet) * UNIT * t.scale };
  }
  function canonical(p: Point) {
    const t = projection();
    return { x: (p.x - t.x) / (UNIT * t.scale), y: (t.y - p.y) / (UNIT * t.scale) + paper.feet };
  }
  function drawImage(image: HTMLCanvasElement, x: number, y: number, scale: number, shadow: boolean) {
    ctx.save(); if (shadow) { ctx.shadowColor = 'rgba(42,44,30,.13)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3; }
    ctx.drawImage(image, x - paper.halfWidth * UNIT * scale, y - paper.halfHeight * UNIT * scale, 2 * paper.halfWidth * UNIT * scale, 2 * paper.halfHeight * UNIT * scale); ctx.restore();
  }
  function drawDoll() {
    const t = projection();
    if (state.mode === 'stage') contact(ctx, t.x, t.y, t.scale);
    if(scene.windowLight && atmosphere?.value()==='on' && state.mode==='stage'){
      const u=UNIT*t.scale;
      warmth(ctx,paper.canvas,t.x-paper.halfWidth*u,t.y+(paper.feet-paper.halfHeight)*u,2*paper.halfWidth*u,2*paper.halfHeight*u,t.x,t.y);
      return;
    }
    drawImage(paper.canvas, t.x, t.y + paper.feet * UNIT * t.scale, t.scale, state.mode === 'stage');
  }
  function sync() { paper.setItems(state.items); paper.update(state.worn, state.mode === 'flat'); }
  function draw(photograph = false) {
    sync(); ctx.clearRect(0, 0, W, H);
    const placed = new Set<Part>();
    const drawLoose = (part: Part) => {
      if (state.worn[part] || placed.has(part) || (drag?.part !== part && scene.hiddenLoose?.(state, part))) return;
      placed.add(part);
      const p = state.loose[part]; drawImage(paper.loose.get(part)!, p.x, p.y, 1, true);
    };
    scene.draw(ctx, state, drawDoll, paper, drawLoose);
    if(rail) drawRail(ctx,rail,paper);
    for (const part of parts) {
      drawLoose(part);
      if(rail?.part===part) drawRail(ctx,rail,paper,true);
    }
    scene.foreground?.(ctx, state);
    if (drag?.moving && !photograph && drag.part !== 'doll') {
      const target = dollPoint(paper.centre(drag.part)), s = projection().scale;
      ctx.save(); ctx.setLineDash([4, 5]); ctx.strokeStyle = '#6b825c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(target.x, target.y, 75 * s, 36 * s, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    atmosphere?.expose(ctx, photograph);
  }
  const pairBoard = (a: Arrangement) => ({ items: a.items } as BoardState);
  function matchEdited(a: Arrangement, index: number) {
    const source = a.items[index], other = matchedPartner(pairBoard(a), source);
    const next = other && matchPair(source, other);
    if (next) a.items = a.items.map(i => i === other ? next : i);
  }
  function describe() {
    $<HTMLButtonElement>('flat').setAttribute('aria-pressed', String(state.mode === 'flat'));
    $<HTMLButtonElement>('stage').setAttribute('aria-pressed', String(state.mode === 'stage'));
    if ($('capelet')) $('capelet').textContent = state.worn[scene.primaryPart ?? 'capelet'] ? 'Lay the capelet beside her' : 'Try the capelet on';
    for (const action of actions) $(action.id).textContent = action.label(state);
    const part = selected.value as Selection, dress = $<HTMLButtonElement>('dress');
    dress.hidden = part === 'doll'; if (part !== 'doll') dress.textContent = state.worn[part] ? 'Lay beside her' : 'Put on';
    hang.hidden = !rail || rail.part !== part || state.worn[part] || nearRail(rail, state, paper);
    if (rail?.part===part && state.worn[part]) dress.textContent='Hang on the rail';
    if (rail && $('capelet') && state.worn.capelet) $('capelet').textContent='Hang the capelet on the rail';
    $('garment-edit').hidden = part === 'doll';
    for (const [i, p] of parts.entries()) selected.querySelector<HTMLOptionElement>(`option[value="${p}"]`)!.textContent = state.items[i].title;
    const hosted = new URL(appLink('index.html', '../../')).origin === location.origin && location.protocol !== 'file:';
    $<HTMLButtonElement>('refold').disabled = !hosted;
    if (!hosted) $('refold-note').textContent = 'This offline copy supports dressing and resizing. Refolding needs the hosted study, where the folding table can return your piece.';
    if (part !== 'doll') {
      const item = state.items[parts.indexOf(part)];
      $<HTMLInputElement>('paper-size').value = String(item.paperSize!.sideCm);
      pairButton.hidden = !pairCandidate(pairBoard(state), item);
      pairButton.textContent = item.pair?.matched ? 'Unlink this pair' : 'Match this pair';
      pairButton.setAttribute('aria-pressed', String(!!item.pair?.matched));
    }
    $('depth').textContent = rail?.part===part && nearRail(rail,state,paper) ? 'Hanging on the rail. Choose Put on or drag it onto her.' : part === 'doll' ? scene.dollHint(state, paper)
      : scene.hiddenLoose?.(state, part) ? 'In the wardrobe. Use an arrow to bring it into view.'
      : `${state.items[parts.indexOf(part)].title} · ${state.worn[part] ? 'on the doll' : 'laid beside her'}. Put on / lay beside her also works behind a post.`;
    $<HTMLButtonElement>('undo').disabled = !history.length;
    canvas.setAttribute('aria-label', scene.canvasLabel(state, parts.filter(p => state.worn[p]).map(p => state.items[parts.indexOf(p)].title).join(', ') || 'no garments'));
  }
  function save() {
    try {
      if (unreadableSave || localStorage.getItem(scene.saveKey) !== savedBytes) throw new Error('Saved arrangement changed or is unreadable');
      const bytes = JSON.stringify(state); localStorage.setItem(scene.saveKey, bytes); savedBytes = bytes; storageAvailable = true;
    }
    catch { storageAvailable = false; status.textContent += ' This arrangement could not be saved. An unreadable or newer save is left untouched; keep this tab open.'; }
  }
  function commit(before: Arrangement, message: string, dropped?: Part) {
    if (scene.validate) {
      sync(); const problem = scene.validate(state, paper);
      if (problem) { state = before; draw(); describe(); status.textContent = problem; return; }
    }
    let note: string | undefined;
    if (scene.settle) { sync(); note = scene.settle(state, paper, dropped); }
    if (JSON.stringify(before) !== JSON.stringify(state)) { history.push({ before }); if (history.length > 40) history.shift(); }
    status.textContent = note ? `${message} ${note}` : message; draw(); describe(); save();
  }
  function keepClip(fn:()=>void) {
    const fixed=rail && nearRail(rail,state,paper);
    fn();
    if(rail && fixed){sync();state.loose[rail.part]=railPoint(rail,paper)}
  }
  function change(fn: () => void, message: string) {
    cancelDrag(); const before = clone(state); fn(); commit(before, message);
  }
  function lay(part: Part) {
    state.worn[part] = false;
    // Stagger spare pieces so even an entirely undressed doll leaves every piece
    // reachable. Selection controls remain available if the player overlaps them.
    state.loose[part] = rail?.part===part ? railPoint(rail,paper) : { ...scene.laySpots[part] };
  }
  function wear(part: Part) {
    if (rail?.part === part && scene.exchange) {
      selected.value = scene.exchange(state);
      sync();
      lay(part);
    } else state.worn[part] = true;
  }
  hang.onclick = () => {
    if (rail) change(() => lay(rail.part), 'Back on the rail.');
  };
  function toggle(part: Part) {
    const name = rail ? state.items[parts.indexOf(part)].title : names[part];
    const message = state.worn[part] ? (rail?.part === part ? 'hung on the rail.' : 'laid beside her.') : 'put on.';
    change(() => { if (state.worn[part]) lay(part); else wear(part); }, `${name} ${message}`);
  }
  function cancelDrag() {
    if (!drag) return; const id = drag.pointer; state = drag.before; drag = undefined;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id); draw(); describe();
  }
  function pointer(e: PointerEvent): Point { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height }; }
  function hit(p: Point): Selection | undefined {
    if (scene.foreground && scene.occludes(p, state, paper)) return;
    for (const part of [...parts].reverse()) if (!state.worn[part]) {
      if (rail?.part===part && clipHit(rail,paper,p)) return;
      if (scene.hiddenLoose?.(state, part) || scene.coversLoose?.(p, state, part, paper)) continue;
      const at = state.loose[part]; if (paper.pickLoose(part, (p.x - at.x) / UNIT, (at.y - p.y) / UNIT)) return part;
    }
    if (rail && clipHit(rail,paper,p)) return;
    if (scene.occludes(p, state, paper)) return;
    const q = canonical(p); return paper.pick(q.x, q.y);
  }
  const walkTo = (to: DollPlace) => { state.doll = scene.walk(state, to, paper); };
  canvas.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return; const p = pointer(e), part = hit(p); if (!part) return;
    e.preventDefault(); selected.value = part; canvas.focus({ preventScroll: true });
    const centre = part === 'doll' ? projection() : state.worn[part] ? dollPoint(paper.centre(part)) : state.loose[part];
    drag = { pointer: e.pointerId, part, start: p, before: clone(state), offset: { x: p.x - centre.x, y: p.y - centre.y }, moving: false };
    canvas.setPointerCapture(e.pointerId); describe();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.pointer !== e.pointerId) return; const p = pointer(e);
    if (!drag.moving && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) < 4) return;
    drag.moving = true;
    if (drag.part === 'doll') walkTo({ x: drag.before.doll.x + p.x - drag.start.x, depth: drag.before.doll.depth - (p.y - drag.start.y) / scene.depthTravel(state.mode) });
    else { state.worn[drag.part] = false; state.loose[drag.part] = clampLoose({ x: p.x - drag.offset.x, y: p.y - drag.offset.y }, scene.looseArea); }
    draw();
  });
  canvas.addEventListener('pointerup', e => {
    if (!drag || drag.pointer !== e.pointerId) return; const done = drag; drag = undefined;
    canvas.releasePointerCapture(e.pointerId);
    if (!done.moving) { describe(); return; }
    let wore = false;
    if (done.part !== 'doll') {
      const target = dollPoint(paper.centre(done.part)), at = state.loose[done.part], s = projection().scale;
      if (rail?.part===done.part && nearRail(rail,state,paper,55)) state.loose[done.part]=railPoint(rail,paper);
      else if (Math.abs(at.x - target.x) < 85 * s && Math.abs(at.y - target.y) < 85 * s) { wear(done.part); wore = true; }
    }
    const name = done.part === 'doll' ? '' : rail ? done.before.items[parts.indexOf(done.part)].title : names[done.part];
    const message = done.part === 'doll' ? 'She moves with everything she is wearing.'
      : wore ? `${name} put on.`
      : rail && rail.part === done.part && nearRail(rail, state, paper) ? 'Back on the rail.'
      : `${name} laid down.`;
    commit(done.before, message, done.part === 'doll' ? undefined : done.part);
  });
  canvas.addEventListener('pointercancel', cancelDrag);
  canvas.addEventListener('lostpointercapture', () => { if (drag) cancelDrag(); });
  function nudge(direction: string) {
    const part = selected.value as Selection, dx = direction === 'left' ? -12 : direction === 'right' ? 12 : 0, dy = direction === 'up' ? -12 : direction === 'down' ? 12 : 0;
    change(() => {
      if (part === 'doll') walkTo({ x: state.doll.x + dx, depth: state.doll.depth - dy / scene.depthTravel(state.mode) });
      else { if (state.worn[part]) { state.loose[part] = dollPoint(paper.centre(part)); state.worn[part] = false; } const p = state.loose[part]; state.loose[part] = clampLoose({ x: p.x + dx, y: p.y + dy }, scene.looseArea); }
    }, part === 'doll' ? 'Doll and outfit moved together.' : `${names[part]} moved separately. Use Put on to dress her again.`);
  }
  canvas.addEventListener('keydown', e => {
    const direction: Record<string, string> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    if (direction[e.key]) { e.preventDefault(); nudge(direction[e.key]); }
    if (e.key === 'Escape') cancelDrag();
  });
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-nudge]')) b.onclick = () => nudge(b.dataset.nudge!);
  selected.onchange = () => { cancelDrag(); describe(); };
  const sizeInput = $<HTMLInputElement>('paper-size');
  for (const [id, delta] of [['smaller', -1], ['larger', 1]] as const) $(id).onclick = () => {
    sizeInput.value = String(clamp((Number(sizeInput.value) || 18) + delta, 1, 30));
  };
  pairButton.onclick = () => {
    const index = parts.indexOf(selected.value); if (index < 0) return;
    const source = state.items[index], other = pairCandidate(pairBoard(state), source); if (!other) return;
    const matched = !source.pair?.matched;
    change(() => {
      const pair = { id: source.pair?.id ?? source.id, matched };
      state.items = state.items.map(i => i.id === source.id || i.id === other.id ? { ...i, pair: { ...pair } } : i);
      if (matched) matchEdited(state, index);
    }, matched ? 'Pair matched. Paper, print and size follow together; each piece keeps its position and angle.' : 'Pair unlinked. Edit each piece separately.');
  };
  $('resize').onsubmit = e => {
    e.preventDefault(); const part = selected.value as Selection; if (part === 'doll') return;
    const index = parts.indexOf(part), item = state.items[index], side = Math.round(Number(sizeInput.value) * 100) / 100;
    if (!Number.isFinite(side) || side < 1 || side > 30) { status.textContent = 'Choose a square from 1 to 30 cm.'; return; }
    const ratio = side / item.paperSize!.sideCm, snapshot = resizeSnapshot(item.snapshot, ratio);
    if (!snapshot) { status.textContent = 'Choose a closer size for this garment.'; return; }
    // The same upper-edge anchor as the workshop: the skirt keeps its waistband.
    const top = paper.bounds.get(part)!.max.y;
    change(() => keepClip(() => { state.items = state.items.map((old, i) => { if (i !== index) return old; const next = { ...old, snapshot, paperSize: { ...old.paperSize!, sideCm: side, ...(old.paperSize?.companionCm ? { companionCm: old.paperSize.companionCm.map(cm => Math.round(cm * ratio * 100) / 100) } : {}) }, y: old.y + top * (1 - ratio) }; return scene.replacement?.(old, next, 'resize') ?? next; }); matchEdited(state, index); }),
      `${names[part]} fitted from a ${side} cm square. Her place and outfit are kept; Undo restores the size.`);
  };
  $('refold').onclick = () => {
    cancelDrag(); const part = selected.value as Selection; if (part === 'doll') return;
    const clipped=rail && nearRail(rail,state,paper);
    const index = parts.indexOf(part), item = structuredClone(state.items[index]);
    if (!item.foldRecipe) return;
    openRefoldTable(item, item.foldRecipe, (title, snapshot, foldRecipe) => {
      const candidate = clone(state);
      candidate.items = state.items.map((old, i) => i === index ? (scene.replacement?.(old, { ...old, title, snapshot, foldRecipe }, 'refold') ?? { ...old, title, snapshot, foldRecipe }) : old);
      matchEdited(candidate, index);
      if(rail && clipped){paper.setItems(candidate.items);candidate.loose[rail.part]=railPoint(rail,paper)}
      // Keep a valid candidate rendered for commit; restore the old wardrobe only on rejection.
      if (scene.validate) { paper.setItems(candidate.items); paper.update(candidate.worn, candidate.mode === 'flat'); const problem = scene.validate(candidate, paper); if (problem) { sync(); return problem; } }
      change(() => { state = candidate; },
        `${names[part]} returned to the scene. Her position, outfit and layers are kept. Undo restores the previous fold.`);
    }, appLink('index.html', '../../'));
  };
  if ($('capelet')) $('capelet').onclick = () => toggle(scene.primaryPart ?? 'capelet');
  for (const action of actions) $(action.id).onclick = () => { cancelDrag(); const before = clone(state); const message = action.apply(state);
    if (rail && scene.exchange && action.id === 'outfit') {
      sync();
      lay(rail.part);
      if (selected.value === rail.part || selected.value === 'over') selected.value = 'over';
    }
    commit(before, message); };
  $('dress').onclick = () => { if (selected.value !== 'doll') toggle(selected.value as Part); };
  for (const w of scene.walks) $(w.id).onclick = () => change(() => { walkTo(w.to); }, w.message);
  for (const mode of ['flat', 'stage'] as const) $(mode).onclick = () => change(() => { state.mode = mode; }, mode === 'flat' ? 'Flat arrangement: every garment keeps its full apparent size.' : 'Shallow stage: upright paper cards, with the whole outfit receding together.');
  $('undo').onclick = () => { cancelDrag(); const previous = history.pop(); if (!previous) return; state = previous.before; if (previous.light) lighting?.set(previous.light); status.textContent = 'Previous arrangement restored.'; draw(); describe(); save(); };
  $('reset').onclick = () => {
    cancelDrag();
    const prior = lighting?.value(), last = history[history.length - 1];
    change(() => { state = opening(); selected.value = 'doll'; }, 'Opening restored. Undo brings your arrangement back.');
    if(scene.resetLight && lighting && prior!==scene.resetLight) {
      if (last === history[history.length - 1]) { history.push({ before:clone(state) }); if (history.length > 40) history.shift(); }
      history[history.length-1].light=prior; lighting.set(scene.resetLight);draw();describe();
    }
  };
  $('photo').onclick = () => {
    cancelDrag(); draw(true); canvas.toBlob(blob => {
      if (!blob) { status.textContent = 'Photograph could not be saved. Please try again.'; return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `${scene.photoName}-${state.mode}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); status.textContent = 'Photograph saved.';
    }, 'image/png');
  };
  draw(); describe(); status.textContent = unreadableSave ? 'The saved study could not be read and has been left untouched. This opening is a temporary view.' : storageAvailable ? 'This study saves separately from your workshop board.' : 'Saving is unavailable; you can still arrange and photograph this study.';
  let previewVersion = 0;
  function editPaper(part: Part) {
    const i = parts.indexOf(part);
    if (i < 0) return;
    selected.value = part;
    describe();
    const item = state.items[i];
    function wearing(design: PaperDesign) {
      const items = state.items.slice();
      items[i] = dressWithPaper(item, design);
      const next = { ...state, items };
      matchEdited(next, i);
      return next;
    }
    openPersonalPaper({
      item, design: item.foldRecipe?.design, sideCm: item.paperSize?.sideCm, title: names[part],
      paperId: item.snapshot.materials.find(m => m.paper?.side === 'front')?.paper?.id,
      preview(design, target) {
        // Render live paper in the normal scene, without making history,
        // overwriting the arrangement or storing a preview ID.
        const before = state;
        const swatch = { ...design, id: 'proof-' + (++previewVersion) };
        PAPERS.push(swatch);
        try {
          state = wearing(swatch);
          const parked = scene.hiddenLoose?.(state, part);
          if (parked) {
            state.loose = { ...state.loose, [part]: { x: W * .81, y: H * .57 } };
          }
          draw(true);
          const out = target.getContext('2d')!;
          out.clearRect(0,0,target.width,target.height);
          out.drawImage(canvas,0,0,target.width,target.height);
        } finally {
          state = before;
          PAPERS.splice(PAPERS.indexOf(swatch),1);
        }
      },
      apply(design) {
        change(() => { state = wearing(design); }, design.name + ' applied. Undo restores the earlier paper.');
      },
      close: () => draw(),
    });
  }
  prints.onclick = () => {
    cancelDrag();
    if (selected.value !== 'doll') { editPaper(selected.value); return; }
    const dialog = document.createElement('dialog');
    dialog.className = 'atelier-choose';
    dialog.setAttribute('aria-label', 'Choose a piece for your paper');
    const heading = document.createElement('h2'); heading.textContent = 'Where shall the print go?';
    dialog.append(heading);
    parts.forEach((p,i) => {
      const b = document.createElement('button');
      b.textContent = state.items[i].title + (state.worn[p] ? '' : ' · set aside');
      b.onclick = () => { dialog.close(); editPaper(p); };
      dialog.append(b);
    });
    const cancel = document.createElement('button'); cancel.textContent = 'Cancel'; cancel.onclick = () => dialog.close();
    dialog.append(cancel); dialog.onclose = () => dialog.remove();
    document.body.append(dialog); dialog.showModal();
  };
  installLookbook(album, {
    saveKey: scene.saveKey, parts, title: document.querySelector('h1')!.textContent!.trim(),
    snapshot() { cancelDrag(); draw(true); return { canvas, arrangement: { ...state, _lighting: lighting?.value() } }; },
    restore(raw) {
      cancelDrag();
      const recovered = scene.readArrangement(raw, paper);
      if (!recovered) return 'Could not read this look. If a personal paper is missing, import its saved file first.';
      const before = state;
      state = recovered;
      sync();
      const problem = scene.validate?.(state,paper);
      if (problem) { state = before; draw(); return problem; }
      history.push({ before, light: lighting?.value() });
      if (history.length > 40) history.shift();
      lighting?.set(JSON.parse(raw)._lighting);
      selected.value = 'doll';
      status.textContent = 'Look restored. Undo brings your previous outfit back.';
      draw(); describe(); save();
    },
  });
  // Read-only inspection for the focused browser checks. The normal controls and
  // real pointer events perform all tested actions.
  Object.assign(window, { [scene.hook]: { getState: () => clone(state), hit: (x: number, y: number) => hit({ x, y }),
    garmentCentre: (p: Part) => state.worn[p] ? dollPoint(paper.centre(p)) : { ...state.loose[p] },
    head: () => dollPoint({ x: 0, y: 1.25 }), projection: () => projection(), saveKey: scene.saveKey,
    occludes: (x: number, y: number) => scene.occludes({ x, y }, state, paper),
    ...(scene.inspect ? { inspect: () => scene.inspect!(state, paper) } : {}) } });
  return { redraw() { draw(); describe(); }, select(part: Part) { if (parts.includes(part)) { cancelDrag(); selected.value = part; describe(); } } };
}
