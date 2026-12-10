import * as THREE from 'three';
import { runStageStudy } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { umbrellaGrip } from '../../src/board/umbrella';
import { projection, depthTravel, bounded, replace, toggleUmbrella } from '../rain/model';
import { prepareScenery, backdrop, foreground, occludes } from '../rain/scenery';
import { identify } from '../rain-sleeve/identify';
import { PARTS, LABELS, SAVE_KEY, LOOSE_AREA, LAY_SPOTS, board, opening, readArrangement, skirtCentred, skirtSlid, isOpeningSkirt, waistbandLabel, toggleWaistband } from './model';

/** A Little Rain: the camp-collar shirt beside the Short-sleeved blouse. The
 * rain doorway study's stage, scenery, doll, pose, umbrella and opening are
 * used as they are; this page adds the two spare tops to her wardrobe and one
 * button for the skirt's waistband. It saves separately from the rain study. */
const UMBRELLA = PARTS.indexOf('umbrella');
const ids = Object.fromEntries(board().items.map((item, i) => [item.id, PARTS[i] === 'blouse' || PARTS[i] === 'vest' ? 'shirt' : PARTS[i]]));

/** Measured from the stage's own render, for the browser check and the notes:
 * what shows of each arm, and the skirt's waistband beside the worn top's hem. */
function measure(paper: PaperDoll) {
  const map = identify(paper, ids), { width, height } = map;
  const data = map.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data;
  const colours: Record<string, [number, number, number]> = { upperArm: [0xcc, 0x79, 0xa7], elbow: [0xf0, 0xe4, 0x42], forearm: [0xe6, 0x9f, 0x00], top: [0x00, 0x72, 0xb2], skirt: [0x00, 0x9e, 0x73] };
  const is = (i: number, [r, g, b]: [number, number, number]) => data[i + 3] > 200 && Math.abs(data[i] - r) < 14 && Math.abs(data[i + 1] - g) < 14 && Math.abs(data[i + 2] - b) < 14;
  // 200 px per board unit; x = 0 is her centre line. Sides are as viewed.
  const cx = width / 2, count = { left: { upperArm: 0, elbow: 0, forearm: 0 }, right: { upperArm: 0, elbow: 0, forearm: 0 } };
  let hemY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4, side = x < cx ? 'left' : 'right';
    for (const k of ['upperArm', 'elbow', 'forearm'] as const) if (is(i, colours[k])) count[side][k]++;
    if (is(i, colours.top) && y > hemY) hemY = y;
  }
  // The skirt's upper edge: how far its paper shows beyond the top's hem on each side, just below that hem.
  const row = (y: number, colour: [number, number, number]) => { let min = -1, max = -1; for (let x = 0; x < width; x++) if (is((y * width + x) * 4, colour)) { if (min < 0) min = x; max = x; } return min < 0 ? null : [(min - cx) / 200, (max + 1 - cx) / 200]; };
  const hem = hemY < 0 ? null : row(hemY - 3, colours.top), band = hemY < 0 ? null : row(hemY + 3, colours.skirt);
  const cm2 = (n: number) => +(n / 400).toFixed(2); // one board unit is 10 cm of paper
  return { showing: { left: { upperArmCm2: cm2(count.left.upperArm), elbowCm2: cm2(count.left.elbow), forearmCm2: cm2(count.left.forearm) },
    right: { upperArmCm2: cm2(count.right.upperArm), elbowCm2: cm2(count.right.elbow), forearmCm2: cm2(count.right.forearm) } },
    hem, band, waistbandBeyondHem: hem && band ? { left: +(hem[0] - band[0]).toFixed(3), right: +(band[1] - hem[1]).toFixed(3) } : null };
}

prepareScenery();
runStageStudy({
  hook: 'rainBlouseStudy', saveKey: SAVE_KEY, photoName: 'rain-blouse',
  wardrobe: { board: board(), parts: PARTS, halfWidth: 4, halfHeight: 5.5 }, labels: LABELS,
  workshopPath: 'index.html?scene=rain-shelter-planter',
  opening, readArrangement, projection, depthTravel,
  replacement: replace,
  primaryAction: { id: 'umbrella', label: a => a.items[UMBRELLA].foldRecipe!.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella', apply: toggleUmbrella },
  actions: [{ id: 'fit', label: waistbandLabel, apply: toggleWaistband }],
  walk: (_, to) => bounded(to.x, to.depth),
  draw(ctx, a, drawDoll) { backdrop(ctx, a); drawDoll(); },
  occludes, foreground,
  looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [{ id: 'door', to: { x: 540, depth: .8 }, message: 'At the doorway. Close her umbrella here, or change what she wears.' },
    { id: 'pavement', to: { x: 715, depth: 0 }, message: 'Back on the wet pavement, carrying everything she wears and holds.' }],
  dollHint: () => 'Drag her head, or use the arrows to walk. Her clothes and held umbrella travel together. The doorway and planter stay put.',
  canvasLabel: (a, wearing) => `${a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement'}: A Little Rain at a shop doorway. She wears or holds ${wearing}. Choose a piece also reaches clothes behind the doorway return.`,
  // The rain study's own room checks, over this wardrobe.
  validate(a, paper) {
    const t = projection(a, paper), b = paper.silhouette();
    const left = t.x + b.minX * 148 * t.scale, right = t.x + b.maxX * 148 * t.scale;
    const top = t.y - (b.maxY - paper.feet) * 148 * t.scale;
    for (const part of PARTS) if (!a.worn[part]) {
      const box = paper.bounds.get(part)!, at = a.loose[part];
      if (at.x + box.min.x * 148 < 12 || at.x + box.max.x * 148 > 1188 || at.y - box.max.y * 148 < 12 || at.y - box.min.y * 148 > 888)
        return 'This loose piece needs more room. Move it toward the middle or try a smaller square; the earlier arrangement is kept.';
    }
    if (left < 12 || right > 1188 || top < 12) return 'This outfit needs more room. Move her toward the middle or try a smaller paper square; the earlier arrangement is kept.';
  },
  inspect(a, paper) {
    const t = projection(a, paper), item = a.items[UMBRELLA], g = umbrellaGrip(item)!, angle = -item.tilt * Math.PI / 180;
    const grip = { x: item.x + g.x * Math.cos(angle) - g.y * Math.sin(angle), y: item.y + g.x * Math.sin(angle) + g.y * Math.cos(angle) };
    // Her raised hand, read from the rendered forearm card: the far end of the strip.
    let figure: THREE.Object3D | undefined;
    (paper as unknown as { scene: THREE.Scene }).scene.traverse(o => { if (o.name === 'Paper figure') figure ??= o; });
    const h = figure!.children[10].localToWorld(new THREE.Vector3(0, -(.72 - .0675), 0));
    return { grip, hand: { x: h.x, y: h.y }, gripFromHandPx: Math.hypot(grip.x - h.x, grip.y - h.y) * 148 * t.scale,
      skirtCentred: skirtCentred(a), skirtSlid: skirtSlid(a), openingSkirt: isOpeningSkirt(a), ...measure(paper),
      tops: Object.fromEntries(['shirt', 'blouse', 'vest'].map(p => { const i = PARTS.indexOf(p), box = paper.bounds.get(p)!; return [p, { worn: a.worn[p], design: a.items[i].foldRecipe?.design, sideCm: a.items[i].paperSize?.sideCm, upperEdge: a.items[i].y + box.max.y, hem: a.items[i].y + box.min.y, halfWidth: box.max.x }]; })) };
  },
});
