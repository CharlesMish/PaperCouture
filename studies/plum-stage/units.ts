import type { BoardItem } from '../../src/board/model';
/** Pure constants and types shared by the Plum stage studies (no assets). */
export const PARTS = ['top', 'skirt', 'capelet'] as const;
export type Part = typeof PARTS[number];
export type Mode = 'flat' | 'stage';
export interface Point { x: number; y: number }
export interface DollPlace { x: number; depth: number }
export interface Arrangement {
  version: 2; items: BoardItem[]; mode: Mode; doll: DollPlace;
  worn: Record<Part, boolean>; loose: Record<Part, Point>;
}
export interface Area { minX: number; maxX: number; minY: number; maxY: number }
export const W = 1200, H = 900, UNIT = 148;
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const clampLoose = (p: Point, a: Area): Point => ({ x: clamp(p.x, a.minX, a.maxX), y: clamp(p.y, a.minY, a.maxY) });

