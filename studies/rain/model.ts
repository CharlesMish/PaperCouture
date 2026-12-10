import source from '../../src/scenes/rain-shelter-planter.board.json?raw';
import { parseBoard, type BoardState, type BoardItem } from '../../src/board/model';
import { PAPERS } from '../../src/papers';
import { umbrellaGrip, captureUmbrella } from '../../src/board/umbrella';
import { clamp, clampLoose, type Arrangement, type Mode } from '../plum-stage/units';
import type { PaperDoll } from '../plum-stage/paperDoll';

export const PARTS = ['skirt', 'shirt', 'leftBoot', 'rightBoot', 'umbrella'];
export const LABELS = { skirt: 'Wrap skirt', shirt: 'Camp-collar shirt', leftBoot: 'Left boot', rightBoot: 'Right boot', umbrella: 'Umbrella' };
export const SAVE_KEY = 'paper-couture:rain-doorway-stage:1';
/** Translate the established board to a doll-centred origin; folds and pose stay intact. */
export function board(): BoardState {
  const b: BoardState = JSON.parse(source), pose = b.appearance!.guideTransforms!.one!;
  for (const item of b.items) { item.x -= pose.x; item.y -= pose.y; }
  pose.x = pose.y = 0;
  return b;
}
export const LOOSE_AREA = { minX: 150, maxX: 1060, minY: 320, maxY: 760 };
export const LAY_SPOTS = { skirt: { x: 1030, y: 610 }, shirt: { x: 1010, y: 400 }, leftBoot: { x: 930, y: 740 }, rightBoot: { x: 1040, y: 740 }, umbrella: { x: 1020, y: 400 } };
export const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: 715, depth: 0 },
  worn: Object.fromEntries(PARTS.map(p => [p, true])), loose: structuredClone(LAY_SPOTS) });
export const depthTravel = (mode: Mode) => mode === 'stage' ? 95 : 40;
export const bounded = (x: number, depth: number) => ({ x: clamp(x, 400, 760), depth: clamp(depth, 0, 1) });
export function projection(a: Arrangement, paper: PaperDoll) {
  const scale = a.mode === 'stage' ? .84 / (1 + .12 * a.doll.depth) : .84;
  // Include the worn boots: their painted soles, not the old board guide box, touch the pavement.
  const feet = Math.min(paper.figure().sole, ...PARTS.filter(p => p.endsWith('Boot') && a.worn[p]).map(p => a.items[PARTS.indexOf(p)].y + paper.bounds.get(p)!.min.y));
  const ground = 775 - depthTravel(a.mode) * a.doll.depth;
  return { x: a.doll.x, y: ground + (feet - paper.feet) * 148 * scale, scale };
}
export function readArrangement(raw: string | null): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 2 || !['flat', 'stage'].includes(a.mode) || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const p of PARTS) if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose?.[p]?.y)) return;
    const original = board();
    const items = parseBoard(JSON.stringify({ ...original, items: a.items }), PAPERS.map(p => p.id)).items;
    if (items.length !== PARTS.length || items.some((i, n) => i.id !== original.items[n].id || i.foldRecipe?.design !== original.items[n].foldRecipe?.design || !i.paperSize)) return;
    return { version: 2, items, mode: a.mode, doll: bounded(a.doll.x, a.doll.depth), worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])), loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], LOOSE_AREA)])) };
  } catch { return; }
}
/** The workshop's grip anchor, including the established -6 degree tilt. */
export function replace(old: BoardItem, next: BoardItem, reason: 'resize' | 'refold'): BoardItem {
  const before = umbrellaGrip(old), after = umbrellaGrip(next);
  if (before && after) {
    const angle = -old.tilt * Math.PI / 180, dx = before.x - after.x, dy = before.y - after.y;
    return { ...next, x: old.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: old.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
  }
  // The boots hold their centres; other garments keep the shared upper-edge resize anchor.
  return reason === 'resize' && old.foldRecipe?.design.startsWith('boot-') ? { ...next, x: old.x, y: old.y } : next;
}
export function toggleUmbrella(a: Arrangement): string {
  const i = PARTS.indexOf('umbrella'), old = a.items[i];
  const paper = old.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
  const umbrella = old.foldRecipe!.umbrella === 'closed' ? 'open' : 'closed';
  const folded = captureUmbrella(paper, old.paperSize!.sideCm, umbrella);
  a.items = a.items.map((item, n) => n === i ? replace(old, { ...old, snapshot: folded.snapshot, foldRecipe: { ...old.foldRecipe!, umbrella } }, 'refold') : item);
  return `Umbrella ${umbrella}. ${a.worn.umbrella ? 'The grip stays in her raised hand.' : 'Its place beside her is kept.'}`;
}
