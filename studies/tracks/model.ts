import source from '../../src/scenes/first-tracks-in-front.board.json';
import { BoardDecor } from '../../src/board/presentation';
import { parseBoard, type BoardState, type BoardItem } from '../../src/board/model';
import { matchScenePairs } from '../../src/board/pairs';
import { PAPERS } from '../../src/papers';
import { clamp, clampLoose, type Arrangement, type Mode } from '../plum-stage/units';
import type { PaperDoll } from '../plum-stage/paperDoll';
export const PARTS = ['top', 'skirt', 'coat', 'leftBoot', 'rightBoot', 'leftMitten', 'rightMitten'];
export const LABELS = { top: 'Cross-wrap top', skirt: 'Pleated skirt', coat: 'Swing coat', leftBoot: 'Left boot', rightBoot: 'Right boot', leftMitten: 'Left mitten', rightMitten: 'Right mitten' };
export const SAVE_KEY = 'paper-couture:first-tracks-stage:1';
let seed: BoardState | undefined;
export function board(): BoardState {
  if (!seed) {
    const b = structuredClone(source) as unknown as BoardState, pose = b.appearance!.guideTransforms!.one!;
    for (const i of b.items) { i.x -= pose.x; i.y -= pose.y; }
    pose.x = pose.y = 0; b.appearance!.scenery = [];
    // The spare is laid in the scene, but its worn anchor is the actual posed hand.
    const decor = new BoardDecor(); decor.sync(b, new Map(), 6, 7, true);
    const hand = decor.guideHands('one')[1];
    b.items[6].x = hand.x; b.items[6].y = hand.y;
    matchScenePairs(b); seed = b;
  }
  return structuredClone(seed);
}
export const LOOSE_AREA = { minX: 100, maxX: 1090, minY: 240, maxY: 760 };
export const LAY_SPOTS = { top: { x: 190, y: 440 }, skirt: { x: 185, y: 660 }, coat: { x: 1000, y: 470 }, leftBoot: { x: 135, y: 760 }, rightBoot: { x: 260, y: 760 }, leftMitten: { x: 940, y: 735 }, rightMitten: { x: 1080, y: 730 } };
export const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: 570, depth: 0 }, worn: Object.fromEntries(PARTS.map(p => [p, p !== 'rightMitten'])), loose: structuredClone(LAY_SPOTS) });
export const depthTravel = (mode: Mode) => mode === 'stage' ? 100 : 35;
export const bounded = (x: number, depth: number) => ({ x: clamp(x, 350, 850), depth: clamp(depth, 0, 1) });
export function projection(a: Arrangement, p: PaperDoll) {
  const scale = a.mode === 'stage' ? .94 / (1 + .14 * a.doll.depth) : .94;
  const feet = Math.min(p.figure().sole, ...PARTS.filter(k => k.endsWith('Boot') && a.worn[k]).map(k => a.items[PARTS.indexOf(k)].y + p.bounds.get(k)!.min.y));
  return { x: a.doll.x, y: 790 - depthTravel(a.mode) * a.doll.depth + (feet - p.feet) * 148 * scale, scale };
}
export function replacement(old: BoardItem, next: BoardItem, reason: 'resize' | 'refold') {
  return reason === 'resize' && /^(boot|mitten)-/.test(old.foldRecipe?.design ?? '') ? { ...next, x: old.x, y: old.y } : next;
}
export function readArrangement(raw: string | null): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 2 || !['flat', 'stage'].includes(a.mode) || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const p of PARTS) if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose?.[p]?.y)) return;
    const original = board(), items = parseBoard(JSON.stringify({ ...original, items: a.items }), PAPERS.map(p => p.id)).items;
    if (items.length !== PARTS.length || items.some((i, n) => i.id !== original.items[n].id || i.foldRecipe?.design !== original.items[n].foldRecipe?.design || !i.paperSize)) return;
    return { version: 2, items, mode: a.mode, doll: bounded(a.doll.x, a.doll.depth), worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])), loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], LOOSE_AREA)])) };
  } catch { return; }
}
