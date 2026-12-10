import * as THREE from 'three';
import { runStageStudy } from '../plum-stage/study';
import { PaperDoll } from '../plum-stage/paperDoll';
import { BoardDecor } from '../../src/board/presentation';
import { buildCampShirt } from '../../src/fold/campShirt';
import { umbrellaGrip } from '../../src/board/umbrella';
import { resizeSnapshot } from '../../src/board/snapshot';
import type { BoardItem, BoardState } from '../../src/board/model';
import { PARTS, LABELS, LOOSE_AREA, LAY_SPOTS, board, readArrangement, bounded, projection, depthTravel, replace, toggleUmbrella } from '../rain/model';
import { prepareScenery, backdrop, foreground, occludes } from '../rain/scenery';
import { captureFolded, raisedSleeveShirt, alignTo } from './construction';

/** Development aid, not built or linked: Astra's rain stage, unchanged, given a
 * study variant of the outfit. `?fold=1` swaps in the raised-sleeve shirt
 * (captured from the real fold engine); `?arm=-7` turns her right upper arm
 * that many degrees about the shoulder (same card, same length) and carries the
 * umbrella with her hand. Nothing shared or saved elsewhere changes: the pose is
 * applied to this page's own render, and the page keeps its own save key. */
const params = new URLSearchParams(location.search);
const fold = params.get('fold') === '1', arm = Number(params.get('arm') ?? 0);
const SHOULDER = new THREE.Vector2(.32, .84), ELBOW = new THREE.Vector2(.58, .37);
const turn = arm * Math.PI / 180;
const elbow = ELBOW.clone().sub(SHOULDER).rotateAround(new THREE.Vector2(), turn).add(SHOULDER);

function poseFigures(root: THREE.Object3D) {
  if (!turn) return;
  root.traverse(figure => {
    if (figure.name !== 'Paper figure' || figure.userData.raisedArm) return;
    // Children per side, as makePaperFigures adds them: upper arm, elbow disc, forearm, foot. Right side last.
    const [upper, disc, forearm] = figure.children.slice(8, 11);
    if (!(forearm instanceof THREE.Group) || !(upper instanceof THREE.Mesh) || !(disc instanceof THREE.Mesh)) throw new Error('Unexpected figure layout');
    for (const card of [upper, disc]) {
      // Rotate the fixed card about the shoulder: no stretch, the same piece of card.
      const p = SHOULDER.clone().sub(SHOULDER.clone().rotateAround(new THREE.Vector2(), turn));
      card.rotation.z = turn; card.position.set(p.x, p.y, card.position.z);
    }
    forearm.position.set(elbow.x, elbow.y, forearm.position.z);
    figure.userData.raisedArm = arm; figure.updateMatrixWorld(true);
  });
}
const sync = BoardDecor.prototype.sync;
BoardDecor.prototype.sync = function (this: BoardDecor, ...args: Parameters<typeof sync>) {
  sync.apply(this, args); poseFigures((this as unknown as { root: THREE.Object3D }).root);
};

/** How far her hand moves in board units, measured on the real figure. */
function handShift(b: BoardState) {
  const probe = new PaperDoll({ board: b, parts: PARTS, halfWidth: 4, halfHeight: 5.5 });
  let figure: THREE.Object3D | undefined;
  (probe as unknown as { scene: THREE.Scene }).scene.traverse(o => { if (o.name === 'Paper figure') figure ??= o; });
  const at = (p: THREE.Vector2) => figure!.localToWorld(new THREE.Vector3(p.x, p.y, 0));
  return at(elbow).sub(at(ELBOW));
}

export function variantBoard(): BoardState {
  const b = board(), items = b.items;
  if (fold) {
    const s = items[1], paper = s.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
    items[1] = { ...s, snapshot: alignTo(s.snapshot, captureFolded(raisedSleeveShirt(), paper, s.paperSize!.sideCm)) };
  }
  if (turn) {
    const d = handShift(board()), u = items[4];
    items[4] = { ...u, x: u.x + d.x, y: u.y + d.y };
  }
  return b;
}

/** The capture route reproduces the saved shirt: the same engine, renderer and scale. */
function verify() {
  const s = board().items[1], paper = s.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
  const again = alignTo(s.snapshot, captureFolded(buildCampShirt(), paper, s.paperSize!.sideCm));
  let max = 0, count = 0;
  s.snapshot.geometries.forEach((g, i) => {
    for (const key of ['position', 'normal', 'uv', 'color'] as const) {
      const a = g[key], c = again.geometries[i][key];
      if (!a && !c) continue;
      if (!a || !c || a.length !== c.length) { max = Infinity; continue; }
      for (let k = 0; k < a.length; k++) { max = Math.max(max, Math.abs(a[k] - c[k])); count++; }
    }
  });
  return { values: count, maxDifference: max, materials: JSON.stringify(s.snapshot.materials) === JSON.stringify(again.materials), parts: s.snapshot.parts.length === again.parts.length };
}

const b = variantBoard();
const opening = () => ({ version: 2 as const, items: structuredClone(b.items) as BoardItem[], mode: 'stage' as const, doll: { x: 715, depth: 0 },
  worn: Object.fromEntries(PARTS.map(p => [p, true])), loose: structuredClone(LAY_SPOTS) });
/** A close-up on the stage's own paper renderer (200 px per board unit), without scenery. */
function closeUp(spec: { umbrella?: 'open' | 'closed'; worn?: Record<string, boolean>; shirtCm?: number } = {}) {
  const a = opening();
  if (spec.umbrella && spec.umbrella !== a.items[4].foldRecipe!.umbrella) toggleUmbrella(a);
  const paper = new PaperDoll({ board: { ...b, items: a.items }, parts: PARTS, halfWidth: 4, halfHeight: 5.5 });
  if (spec.shirtCm) {
    const s = a.items[1], ratio = spec.shirtCm / s.paperSize!.sideCm, top = paper.bounds.get('shirt')!.max.y;
    a.items[1] = { ...s, y: s.y + top * (1 - ratio), snapshot: resizeSnapshot(s.snapshot, ratio)!, paperSize: { sideCm: spec.shirtCm } };
  }
  paper.setItems(a.items);
  paper.update({ ...Object.fromEntries(PARTS.map(p => [p, true])), ...(spec.worn ?? {}) }, false);
  return paper.canvas.toDataURL();
}
Object.assign(window, { rainSleeveCandidate: { verify, closeUp, fold, arm, elbow: [elbow.x, elbow.y] } });
prepareScenery();
runStageStudy({
  hook: 'rainStudy', saveKey: `paper-couture:rain-sleeve-candidate:fold${+fold}:arm${arm}`, photoName: 'rain-sleeve-candidate',
  wardrobe: { board: b, parts: PARTS, halfWidth: 4, halfHeight: 5.5 }, labels: LABELS,
  workshopPath: 'index.html?scene=rain-shelter-planter',
  opening, readArrangement: raw => { const a = readArrangement(raw); return a && { ...a, items: a.items.map((item, i) => i === 1 || i === 4 ? b.items[i] : item) }; },
  projection, depthTravel, replacement: replace,
  primaryAction: { id: 'umbrella', label: a => a.items[4].foldRecipe!.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella', apply: toggleUmbrella },
  walk: (_, to) => bounded(to.x, to.depth),
  draw(ctx, a, drawDoll) { backdrop(ctx, a); drawDoll(); },
  occludes, foreground, looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [{ id: 'door', to: { x: 540, depth: .8 }, message: 'At the doorway.' }, { id: 'pavement', to: { x: 715, depth: 0 }, message: 'Back on the wet pavement.' }],
  dollHint: () => 'Study variant of the rain stage.',
  canvasLabel: () => 'Rain sleeve study variant.',
  validate: () => undefined,
  inspect(a, paper) {
    // As the rain stage reports its grip, plus where her right hand actually is on this render.
    const t = projection(a, paper), item = a.items[4], g = umbrellaGrip(item)!, angle = -item.tilt * Math.PI / 180;
    const grip = { x: item.x + g.x * Math.cos(angle) - g.y * Math.sin(angle), y: item.y + g.x * Math.sin(angle) + g.y * Math.cos(angle) };
    let figure: THREE.Object3D | undefined;
    (paper as unknown as { scene: THREE.Scene }).scene.traverse(o => { if (o.name === 'Paper figure') figure ??= o; });
    // Read the hand from the rendered right forearm card itself: its far end, along the strip.
    const forearm = figure!.children[10];
    const h = forearm.localToWorld(new THREE.Vector3(0, -(.72 - .0675), 0));
    const screen = (p: { x: number; y: number }) => ({ x: t.x + p.x * 148 * t.scale, y: t.y - (p.y - paper.feet) * 148 * t.scale });
    return { grip, hand: { x: h.x, y: h.y }, screenGrip: screen(grip), screenHand: screen(h), t, elbow: [elbow.x, elbow.y] };
  },
});
