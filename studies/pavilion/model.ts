/** A deliberately bounded theatre study. Its save never enters the pinboard. */
export const SAVE_KEY = 'paper-couture:pavilion-study:1';
export const PARTS = ['top', 'skirt', 'capelet'] as const;
export type Part = typeof PARTS[number];
export type Mode = 'flat' | 'stage';
export interface Point { x: number; y: number }
export interface Arrangement {
  version: 1; mode: Mode; doll: { x: number; depth: number };
  worn: Record<Part, boolean>; loose: Record<Part, Point>;
}
export const W = 1200, H = 900, UNIT = 148;
export const opening = (): Arrangement => ({ version: 1, mode: 'stage', doll: { x: 610, depth: 0 },
  worn: { top: true, skirt: true, capelet: false },
  loose: { top: { x: 1025, y: 400 }, skirt: { x: 1025, y: 635 }, capelet: { x: 1025, y: 360 } } });
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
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
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 1 || !['flat', 'stage'].includes(a.mode)
      || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const part of PARTS) if (typeof a.worn?.[part] !== 'boolean'
      || !Number.isFinite(a.loose?.[part]?.x) || !Number.isFinite(a.loose?.[part]?.y)) return;
    return { version: 1, mode: a.mode, doll: boundedDoll(a.doll.x, a.doll.depth),
      worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])) as Arrangement['worn'],
      loose: Object.fromEntries(PARTS.map(p => [p, { x: clamp(a.loose[p].x, 160, 1050), y: clamp(a.loose[p].y, 280, 680) }])) as Arrangement['loose'] };
  } catch { return; }
}
