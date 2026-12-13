import * as THREE from 'three';
import { type StageScene, type StageAction } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import type { Arrangement } from '../plum-stage/units';
import { umbrellaGrip } from '../../src/board/umbrella';
import { projection, depthTravel, bounded, replace, toggleUmbrella } from '../rain/model';
import { prepareScenery, backdrop, foreground, occludes } from '../rain/scenery';
import { identify } from '../rain-sleeve/identify';
import { PARTS, LABELS, SAVE_KEY, LOOSE_AREA, LAY_SPOTS, ARRANGEMENTS, SKIRT_UPPER_EDGE, arrange, board, current, opening, readArrangement } from './model';

/** A Little Rain: the blouse and three ways to meet a bottom. The stage,
 * scenery, doll, pose, boots and umbrella are the rain study's; the blouse is
 * the Rain blouse study's. Three buttons set the three arrangements compared;
 * the usual wardrobe controls still dress, resize and refold every piece. */
const UMBRELLA = PARTS.indexOf('umbrella'), BLOUSE = PARTS.indexOf('blouse');
let doll: PaperDoll | undefined;

/** The junction, read from the stage's own render with every paper in a flat
 * colour for its owner: where the blouse's visible paper ends and the worn
 * bottom's begins, and how wide each is there. Board units; her centre line is
 * x = 0 and sides are as viewed. */
function junction(a: Arrangement, paper: PaperDoll) {
  const slot = a.worn.over ? PARTS.indexOf('over') : a.worn.under ? PARTS.indexOf('under') : -1;
  if (slot < 0 || a.worn.over === a.worn.under) return null;
  const ids = Object.fromEntries(a.items.map((item, i) => [item.id, i === BLOUSE ? 'shirt' : i === slot ? 'skirt' : i === UMBRELLA ? 'umbrella' : PARTS[i].endsWith('Boot') ? PARTS[i] : 'none']));
  const map = identify(paper, ids), { width, height } = map, data = map.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data;
  const colours = { card: [0x8a, 0x8a, 0x8a], blouse: [0x00, 0x72, 0xb2], blouseBack: [0x56, 0xb4, 0xe9], bottom: [0x00, 0x9e, 0x73], bottomBack: [0x93, 0xdd, 0xc4] } as const;
  type Key = keyof typeof colours;
  const is = (x: number, y: number, k: Key) => { const i = (y * width + x) * 4, [r, g, b] = colours[k]; return data[i + 3] > 200 && Math.abs(data[i] - r) < 14 && Math.abs(data[i + 1] - g) < 14 && Math.abs(data[i + 2] - b) < 14; };
  const cx = width / 2, cy = height / 2, unit = 200, row = (y: number) => Math.round(cy - y * unit), n = (v: number) => +v.toFixed(3);
  const span = (y: number, keys: Key[]) => { let min = -1, max = -1; for (let x = 0; x < width; x++) if (keys.some(k => is(x, row(y), k))) { if (min < 0) min = x; max = x; } return min < 0 ? null : [n((min - cx) / unit), n((max + 1 - cx) / unit)]; };
  // Down her centre line: the last row of blouse, the first row of bottom, and any bare card between them.
  let blouseEnds: number | null = null, bottomBegins: number | null = null, card = 0;
  for (let y = row(1.1); y < row(-1.4); y++) {
    if (is(cx, y, 'blouse') || is(cx, y, 'blouseBack')) blouseEnds = n((cy - (y + 1)) / unit);
    else if (bottomBegins === null && (is(cx, y, 'bottom') || is(cx, y, 'bottomBack'))) bottomBegins = n((cy - y) / unit);
    else if (blouseEnds !== null && bottomBegins === null && is(cx, y, 'card')) card++;
  }
  const item = a.items[slot], box = paper.bounds.get(PARTS[slot])!, edge = item.y + box.max.y, blouseHem = a.items[BLOUSE].y + paper.bounds.get('blouse')!.min.y;
  return { bottom: item.foldRecipe?.design, over: a.worn.over, bottomUpperEdge: n(edge), bottomHem: n(item.y + box.min.y), blouseHemPaper: n(blouseHem),
    // How much of one paper lies behind the other at the junction.
    overlap: a.worn.blouse ? n(edge - blouseHem) : null,
    visible: a.worn.blouse ? { blouseEnds, bottomBegins, cardBetween: n(card / unit) } : null,
    waistband: span(edge - .02, ['bottom', 'bottomBack']), blouseAbove: a.worn.blouse ? span(Math.max(edge, blouseHem) + .05, ['blouse', 'blouseBack']) : null,
    bottomAtHem: span(item.y + box.min.y + .02, ['bottom', 'bottomBack']) };
}

const buttons: StageAction[] = ARRANGEMENTS.map((r, i) => ({ id: `arrangement-${i + 1}`,
  label: a => `${current(a) === r.id ? 'Now: ' : ''}${i + 1} · ${r.name}`, apply: a => arrange(a, r.id) }));

export function rainBottomScene(hand: 'left' | 'right' = 'right'): StageScene {
prepareScenery();
return {
  hook: 'rainBottomStudy', saveKey: SAVE_KEY, photoName: 'rain-bottom',
  wardrobe: { board: board(), parts: PARTS, halfWidth: 4, halfHeight: 5.5 }, labels: LABELS,
  workshopPath: 'index.html?scene=rain-shelter-planter',
  opening, readArrangement, projection, depthTravel,
  replacement: replace,
  primaryAction: { id: 'umbrella', label: a => a.items[UMBRELLA].foldRecipe!.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella', apply: toggleUmbrella },
  actions: buttons,
  walk: (_, to) => bounded(to.x, to.depth),
  draw(ctx, a, drawDoll, paper) { doll = paper; backdrop(ctx, a); drawDoll(); },
  occludes, foreground,
  looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [{ id: 'door', to: { x: 540, depth: .8 }, message: 'At the doorway.' },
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
    let figure: THREE.Object3D | undefined;
    (paper as unknown as { scene: THREE.Scene }).scene.traverse(o => { if (o.name === 'Paper figure') figure ??= o; });
    const h = figure!.children[hand === 'left' ? 6 : 10].localToWorld(new THREE.Vector3(0, -(.72 - .0675), 0));
    return { arrangement: current(a) ?? null, gripFromHandPx: Math.hypot(grip.x - h.x, grip.y - h.y) * 148 * t.scale, skirtUpperEdge: SKIRT_UPPER_EDGE, junction: junction(a, paper) };
  },
};
}
// The dressed doll as the stage renders her, 200 px per board unit, for close-up pictures.
Object.assign(window, { rainBottomCloseUp: () => doll?.canvas.toDataURL() });
