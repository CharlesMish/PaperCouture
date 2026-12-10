import { clamp, originalItems, readStored, type Arrangement, type Mode } from '../plum-stage/garments';
export { originalBoard, originalItems, PARTS, W, H, UNIT, clamp } from '../plum-stage/garments';
export type { Part, Mode, Point, Arrangement } from '../plum-stage/garments';
/** Shared workshop garment records, with a separate stage arrangement. */
export const SAVE_KEY = 'paper-couture:pavilion-study:1';
export const LOOSE_AREA = { minX: 160, maxX: 1050, minY: 280, maxY: 680 };
export const opening = (): Arrangement => ({ version: 2, items: originalItems(), mode: 'stage', doll: { x: 610, depth: 0 },
  worn: { top: true, skirt: true, capelet: false },
  loose: { top: { x: 1025, y: 400 }, skirt: { x: 1025, y: 635 }, capelet: { x: 1025, y: 360 } } });
export function boundedDoll(x: number, depth: number) {
  return { x: clamp(x, 350, 780), depth: clamp(depth, 0, 1) };
}
/** Upright cards stay frontal. Only the whole dressed doll recedes. */
export function projection(a: Arrangement) {
  const scale = a.mode === 'stage' ? 1 / (1 + .14 * a.doll.depth) : 1;
  return { x: a.doll.x, y: 790 - depthTravel(a.mode) * a.doll.depth, scale };
}
export const depthTravel = (mode: Mode) => mode === 'stage' ? 105 : 45;
export function readArrangement(raw: string | null): Arrangement | undefined {
  return readStored(raw, { legacy: true, loose: LOOSE_AREA, doll: d => boundedDoll(d.x, d.depth) });
}
