import * as THREE from 'three';
import { runStageStudy } from '../plum-stage/study';
import { PaperDoll } from '../plum-stage/paperDoll';
import type { BoardItem, BoardState } from '../../src/board/model';
type FoldRecipe = NonNullable<BoardItem['foldRecipe']>;
import type { Construction } from '../../src/fold/construction';
import { buildTimeline } from '../../src/fold/timeline';
import { modelPoly } from '../../src/fold/engine';
import { buildLapelVest } from '../../src/fold/lapelVest';
import { umbrellaGrip } from '../../src/board/umbrella';
import { PARTS, LABELS, LOOSE_AREA, LAY_SPOTS, board, bounded, projection, depthTravel, replace, toggleUmbrella } from '../rain/model';
import { prepareScenery, backdrop, foreground, occludes } from '../rain/scenery';
import { captureFolded } from '../rain-sleeve/construction';
import { buildBlouse, RAIN_BLOUSE } from './blouse';

/** Development aid, not built or linked: Astra's rain stage, unchanged, with
 * the camp shirt swapped for a study top. `?top=camp` (the shipped opening),
 * `?top=vest` (the existing Lapel vest, short) or `?top=blouse` (this study's
 * short-sleeved construction). Same doll, pose, skirt, boots, umbrella, papers
 * and scenery; the page keeps its own save key and always opens fresh. */
export type TopId = 'camp' | 'vest' | 'blouse';
export const TOPS: Record<Exclude<TopId, 'camp'>, { title: string; build: () => Construction; sideCm: number; top: number; recipe?: FoldRecipe }> = {
  // Sizes and heights from the study's fit search: the top edge's height on the doll, in board units.
  vest: { title: 'Lapel vest', build: () => buildLapelVest('short'), sideCm: 17, top: 1.02, recipe: { design: 'vest', vestLength: 'short' } as FoldRecipe },
  // No recipe yet: the blouse is not a design, so Refold is inert on it.
  blouse: { title: 'Short-sleeved blouse (study)', build: () => buildBlouse(RAIN_BLOUSE), sideCm: 21, top: 1 },
};

/** The study top as a board item in the shirt's place, captured from the real fold engine. */
export function topItem(shirt: BoardItem, id: Exclude<TopId, 'camp'>): BoardItem {
  const t = TOPS[id], c = t.build(), k = t.sideCm / 20;
  const pts = buildTimeline(c.ops).states.at(-1)!.facets.flatMap(f => modelPoly(f));
  const ys = pts.map(p => p.y), xs = pts.map(p => p.x), maxY = Math.max(...ys);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + maxY) / 2;
  const paper = shirt.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
  const snapshot = captureFolded(c, paper, t.sideCm);
  // A capture is centred on its own bounds; place that centre so the top edge sits at t.top on the doll.
  return { ...shirt, title: t.title, snapshot, paperSize: { sideCm: t.sideCm }, foldRecipe: t.recipe,
    x: k * cx, y: t.top - k * maxY + k * cy };
}

const params = new URLSearchParams(location.search);
const top = (['camp', 'vest', 'blouse'].includes(params.get('top') ?? '') ? params.get('top') : 'blouse') as TopId;
const b: BoardState = board();
if (top !== 'camp') b.items[1] = topItem(b.items[1], top);
const labels = { ...LABELS, shirt: top === 'camp' ? LABELS.shirt : TOPS[top].title };
const opening = () => ({ version: 2 as const, items: structuredClone(b.items) as BoardItem[], mode: 'stage' as const, doll: { x: 715, depth: 0 },
  worn: Object.fromEntries(PARTS.map(p => [p, true])), loose: structuredClone(LAY_SPOTS) });

/** A close-up on the stage's own paper renderer (200 px per board unit), without scenery. */
function closeUp(spec: { umbrella?: 'open' | 'closed'; worn?: Record<string, boolean> } = {}) {
  const a = opening();
  if (spec.umbrella && spec.umbrella !== a.items[4].foldRecipe!.umbrella) toggleUmbrella(a);
  const paper = new PaperDoll({ board: { ...b, items: a.items }, parts: PARTS, halfWidth: 4, halfHeight: 5.5 });
  paper.update({ ...Object.fromEntries(PARTS.map(p => [p, true])), ...(spec.worn ?? {}) }, false);
  return paper.canvas.toDataURL();
}
Object.assign(window, { rainTops: { top, closeUp, item: () => ({ x: b.items[1].x, y: b.items[1].y, sideCm: b.items[1].paperSize?.sideCm }) } });
prepareScenery();
runStageStudy({
  hook: 'rainStudy', saveKey: `paper-couture:rain-tops-study:${top}`, photoName: `rain-top-${top}`,
  wardrobe: { board: b, parts: PARTS, halfWidth: 4, halfHeight: 5.5 }, labels,
  workshopPath: 'index.html?scene=rain-shelter-planter',
  opening, readArrangement: () => undefined,
  projection, depthTravel, replacement: replace,
  primaryAction: { id: 'umbrella', label: a => a.items[4].foldRecipe!.umbrella === 'closed' ? 'Open umbrella' : 'Close umbrella', apply: toggleUmbrella },
  walk: (_, to) => bounded(to.x, to.depth),
  draw(ctx, a, drawDoll) { backdrop(ctx, a); drawDoll(); },
  occludes, foreground, looseArea: LOOSE_AREA, laySpots: LAY_SPOTS,
  walks: [{ id: 'door', to: { x: 540, depth: .8 }, message: 'At the doorway.' }, { id: 'pavement', to: { x: 715, depth: 0 }, message: 'Back on the wet pavement.' }],
  dollHint: () => 'Study variant of the rain stage.',
  canvasLabel: () => `Rain tops study: ${labels.shirt}.`,
  validate: () => undefined,
  inspect(a, paper) {
    // As the rain stage reports its grip, plus her right hand read from the rendered forearm card.
    const t = projection(a, paper), item = a.items[4], g = umbrellaGrip(item)!, angle = -item.tilt * Math.PI / 180;
    const grip = { x: item.x + g.x * Math.cos(angle) - g.y * Math.sin(angle), y: item.y + g.x * Math.sin(angle) + g.y * Math.cos(angle) };
    let figure: THREE.Object3D | undefined;
    (paper as unknown as { scene: THREE.Scene }).scene.traverse(o => { if (o.name === 'Paper figure') figure ??= o; });
    const h = figure!.children[10].localToWorld(new THREE.Vector3(0, -(.72 - .0675), 0));
    return { grip, hand: { x: h.x, y: h.y }, t, worn: a.worn, top: paper.bounds.get('shirt') };
  },
});
