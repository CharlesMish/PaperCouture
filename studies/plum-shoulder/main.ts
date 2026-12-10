import { runStageStudy } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { historicalItems, originalBoard, originalItems, readStored, type Arrangement } from '../plum-stage/garments';
import { backdrop, pavilionBack, pavilionFront, frontAt } from '../pavilion/scenery';
import { LOOSE_AREA, projection, boundedDoll, depthTravel } from '../pavilion/model';
import { classify, identify, OWNERS, type Owner } from '../plum-fit/identify';
import { SHOULDER_FOLDS, shoulderOf, withShoulder } from './shoulders';

/** Plum Blossom: a shoulder fit study. The pavilion's scenery, doll, pose and
 * projection, with the centred skirt (fit A), the capelet and one change under
 * test: the Oat top's shoulder fold. It opens on the classic fold, the fixed
 * evidence (`historicalItems`), whatever the scene now ships; the deeper fold,
 * now the scene's own, is one step away. */
const SAVE_KEY = 'paper-couture:plum-shoulder-study:1';
const CLASSIC = historicalItems()[0];
const SHIPPED = CLASSIC.snapshot;
const items = () => originalItems().map((item, i) => i === 0 ? structuredClone(CLASSIC) : item);
const opening = (): Arrangement => ({ version: 2, items: items(), mode: 'stage', doll: { x: 610, depth: 0 },
  worn: { top: true, skirt: true, capelet: false },
  loose: { top: { x: 1025, y: 400 }, skirt: { x: 1025, y: 635 }, capelet: { x: 1025, y: 360 } } });
const shoulder = (a: Arrangement) => shoulderOf(a.items[0], SHIPPED);
const inside = (depth: number) => depth > .48;
const ids = Object.fromEntries(originalBoard().items.map((item, i) => [item.id, (['top', 'skirt', 'capelet'] as const)[i]]));
let doll: PaperDoll | undefined;

/** "Which paper is which": the live ownership map of her shoulders. */
const panel = document.getElementById('which') as HTMLDetailsElement, view = document.getElementById('which-map') as HTMLCanvasElement;
const legend: [Owner, string][] = [['doll', 'Doll card'], ['top:front', 'Oat top'], ['top:back', 'Oat top, paper backing'], ['top:lining', 'Oat top, lining'],
  ['skirt:front', 'Skirt'], ['capelet:front', 'Capelet'], ['capelet:back', 'Capelet, paper backing'], ['capelet:lining', 'Capelet, lining']];
document.getElementById('which-legend')!.innerHTML = legend.map(([k, label]) => `<li><span style="background:${OWNERS[k]}"></span>${label}</li>`).join('');
// Shoulders and upper arms: board x ±1.1, y 1.15 to 0.0 (the doll capture is 200 px per unit, centred).
const CROP = { x: 480 - 220, y: 560 - 230, w: 440, h: 230 };
let pending = 0;
function scheduleMap() { if (!panel.open || pending) return; pending = requestAnimationFrame(() => { pending = 0; drawMap(); }); }
function drawMap() {
  if (!doll) return;
  const map = identify(doll, ids), c = view.getContext('2d')!;
  c.clearRect(0, 0, view.width, view.height); c.drawImage(map, CROP.x, CROP.y, CROP.w, CROP.h, 0, 0, view.width, view.height);
  view.dataset.owners = [...new Set(classify(map).filter(Boolean))].sort().join(' ');
}
/** Outer edges of the given owners on each side, row by row across the sloping
 * shoulders and upper arms, and how much Oat lies outside the capelet. Read
 * from the same render as the picture; antialiased edge pixels count for
 * nobody. */
function shoulders(keys: Owner[]) {
  if (!doll) return null;
  const map = identify(doll, ids), owner = classify(map, 18), width = map.width, rows: { y: number; left: number | null; right: number | null }[] = [];
  const at = (x: number, y: number) => owner[y * width + x];
  for (let y = 405; y <= 445; y += 5) {
    let left = null, right = null;
    for (let x = 330; x < 480 && left === null; x++) if (keys.includes(at(x, y)!)) left = x;
    for (let x = 630; x > 480 && right === null; x--) if (keys.includes(at(x, y)!)) right = x;
    rows.push({ y, left, right });
  }
  // Oat beyond the capelet's outer edge, each side on its own, where the capelet reaches that row.
  let outside = 0;
  for (let y = 372; y < 480; y++) {
    let l = -1, r = -1;
    for (let x = 330; x < 480 && l < 0; x++) if (at(x, y)?.startsWith('capelet')) l = x;
    for (let x = 630; x >= 480 && r < 0; x--) if (at(x, y)?.startsWith('capelet')) r = x;
    if (l >= 0) for (let x = 330; x < l; x++) if (at(x, y)?.startsWith('top')) outside++;
    if (r >= 0) for (let x = 630; x > r; x--) if (at(x, y)?.startsWith('top')) outside++;
  }
  const cm = 1.75 / 3.375 * 100 / 200;
  return { rows, oatOutsideCapeletCm2: +(outside * cm * cm).toFixed(2) };
}

runStageStudy({
  hook: 'plumShoulderStudy', saveKey: SAVE_KEY, photoName: 'plum-shoulder',
  readArrangement: raw => readStored(raw, { legacy: false, loose: LOOSE_AREA, doll: d => boundedDoll(d.x, d.depth) }), opening,
  projection: a => projection(a), depthTravel,
  walk: (_, to) => boundedDoll(to.x, to.depth),
  primaryAction: {
    id: 'shoulder',
    label: a => shoulder(a) === 1 ? 'Back to the classic shoulder fold' : 'Try the deeper shoulder fold',
    apply(a) {
      // Only the top's folded sheet changes; its place, size and print, the skirt, the capelet and her place are kept.
      const next = shoulder(a) === 1 ? 0 : 1, top = withShoulder(a.items[0], next, SHIPPED);
      if (!top) return 'This top has another fold now. Restore opening to compare the shoulder folds again.';
      a.items = a.items.map((item, i) => i === 0 ? top : item); // a new list, so the doll rebuilds
      return `${SHOULDER_FOLDS[next].name}. ${SHOULDER_FOLDS[next].summary}`;
    },
  },
  draw(ctx, a, drawDoll, paper) {
    doll = paper;
    backdrop(ctx, a.mode); pavilionBack(ctx, a.mode);
    const behind = a.mode === 'stage' && inside(a.doll.depth);
    if (behind) drawDoll();
    pavilionFront(ctx, a.mode);
    if (!behind) drawDoll();
    scheduleMap();
  },
  occludes: (p, a) => a.mode === 'stage' && inside(a.doll.depth) && frontAt(p.x, p.y),
  looseArea: LOOSE_AREA,
  laySpots: { top: { x: 1030, y: 300 }, skirt: { x: 1030, y: 660 }, capelet: { x: 1010, y: 460 } },
  walks: [
    { id: 'shelter', to: { x: 520, depth: .9 }, message: 'Beneath the roof. Her whole outfit stays together.' },
    { id: 'path', to: { x: 610, depth: 0 }, message: 'Back on the stone path.' },
  ],
  dollHint: a => a.mode === 'stage' ? 'Up / down moves her farther back / nearer. Her whole outfit travels together.' : 'Up / down moves her on the flat arrangement. Her size stays the same.',
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: Plum Blossom at a garden pavilion, ${shoulder(a) >= 0 ? SHOULDER_FOLDS[shoulder(a)].name.toLowerCase() : 'her top refolded'}. She wears ${wearing.toLowerCase()}. Drag her head to walk. Arrow keys move the selected piece.`,
  inspect: a => ({ shoulder: shoulder(a), folds: SHOULDER_FOLDS.map(f => f.id) }),
});

panel.addEventListener('toggle', () => { if (panel.open) drawMap(); });
Object.assign(window, { plumShoulderWhich: {
  draw: () => { drawMap(); return view.toDataURL(); },
  shoulders: (keys: Owner[]) => shoulders(keys),
} });
