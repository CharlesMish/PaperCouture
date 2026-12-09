import { clamp, UNIT, type Area, type DollPlace, type Mode } from '../plum-stage/units';
import type { BoardItem } from '../../src/board/model';

/** Before the Recital: a waiting room, staged as one elevation.
 *
 * The room is Diorama Lab's corrected "Open waiting" nook (see
 * open-waiting/PROVENANCE.md): two registered SVG layers on one canvas and one
 * ground line. The doll, her loose garments and the ticket are all drawn at the
 * shared stage's scale 1, where her cut-card figure (3.375 board units, crown
 * of the head to sole, measured in the gate study) is the lab's 1.75 m module.
 * The room uses that same metre. Nothing in the room is redrawn. */
export const PARTS = ['gown', 'coat'] as const;
export const LABELS: Record<string, string> = { gown: 'Gown', coat: 'Coat' };
export const SAVE_KEY = 'paper-couture:recital-room-study:1';
export const FIGURE_UNITS = 3.375, MODULE_M = 1.75;
export const PX_PER_M = UNIT * FIGURE_UNITS / MODULE_M;
/** Canvas y of the room's ground line, and where the room's SVG origin sits. */
export const GROUND_Y = 860;
export const depthTravel = (_: Mode) => 105;

export interface Nook {
  width: number; height: number; groundY: number; craftScale: number;
  /** Bench seat top and front edge, back rail top, bench ends; window frame; wall return. In SVG units. */
  seatTop: number; seatFront: number; backTop: number; benchL: number; benchR: number; backL: number; backR: number;
  windowL: number; windowR: number; windowTop: number; sill: number; returnL: number;
}
const num = (tag: string, name: string) => {
  const m = tag.match(new RegExp(`\\s${name}="([-\\d.]+)"`)); if (!m) throw new Error(`Nook SVG lacks ${name}`);
  return Number(m[1]);
};
const rects = (svg: string, part: string) => [...svg.matchAll(new RegExp(`<rect\\b[^>]*data-part="${part}"[^>]*>`, 'g'))]
  .map(m => ({ x: num(m[0], 'x'), y: num(m[0], 'y'), w: num(m[0], 'width'), h: num(m[0], 'height') }));
function root(svg: string) {
  const tag = svg.match(/<svg\b[^>]*>/)?.[0]; if (!tag) throw new Error('Not an SVG');
  const box = tag.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); if (!box) throw new Error('Nook SVG lacks its viewBox');
  return { width: Number(box[1]), height: Number(box[2]), groundY: num(tag, 'data-ground-y'), craftScale: num(tag, 'data-craft-scale') };
}
/** Read the lab's own registration and the parts the study stands things on. */
export function register(background: string, foreground: string): Nook {
  const back = root(background), front = root(foreground);
  for (const key of ['width', 'height', 'groundY', 'craftScale'] as const)
    if (back[key] !== front[key]) throw new Error(`Nook layers disagree on ${key}`);
  const seat = rects(foreground, 'seat-top')[0], apron = rects(foreground, 'seat-front')[0], rail = rects(background, 'top-rail')[0];
  const frames = rects(background, 'window-frame'), sill = rects(background, 'window-sill')[0], ret = rects(foreground, 'wall-return')[0];
  if (!seat || !apron || !rail || frames.length !== 3 || !sill || !ret) throw new Error('Nook export is missing a bench, window or return part');
  // The wall must be drawn first: every bench-back part follows it in the background.
  const order = [...background.matchAll(/data-part="([a-z-]+)"/g)].map(m => m[1]);
  if (order.indexOf('wall-face') !== 0 || order.indexOf('top-rail') < order.indexOf('wall-face')) throw new Error('Nook wall would paint over the bench');
  return { ...back, seatTop: seat.y, seatFront: apron.y, backTop: rail.y, benchL: seat.x, benchR: seat.x + seat.w, backL: rail.x, backR: rail.x + rail.w,
    windowL: Math.min(...frames.map(f => f.x)), windowR: Math.max(...frames.map(f => f.x + f.w)), windowTop: Math.min(...frames.map(f => f.y)),
    sill: sill.y, returnL: ret.x };
}
export const metres = (nook: Nook, units: number) => units * nook.craftScale / 1000;
/** One transform for both layers: SVG units to canvas pixels, ground on GROUND_Y. */
export function placement(nook: Nook, canvasWidth = 1200) {
  const k = PX_PER_M * nook.craftScale / 1000;
  return { k, x: (canvasWidth - nook.width * k) / 2, y: GROUND_Y - nook.groundY * k, w: nook.width * k, h: nook.height * k };
}
export const screen = (nook: Nook) => {
  const at = placement(nook), X = (u: number) => at.x + u * at.k, Y = (u: number) => at.y + u * at.k;
  return { at, X, Y, benchL: X(nook.benchL), benchR: X(nook.benchR), seatTop: Y(nook.seatTop), seatFront: Y(nook.seatFront),
    backTop: Y(nook.backTop), windowL: X(nook.windowL), windowR: X(nook.windowR), returnL: X(nook.returnL) };
};

/** Extent of a folded capture about its own origin, from its stored geometry. */
export function captureBounds(item: Pick<BoardItem, 'snapshot'>): Area {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const s = item.snapshot as unknown as { geometries: { position: number[] }[]; parts: { geometry?: number; matrix: number[] }[] };
  for (const part of s.parts) {
    if (part.geometry == null) continue;
    const g = s.geometries[part.geometry].position, m = part.matrix;
    for (let i = 0; i < g.length; i += 3) {
      const x = m[0] * g[i] + m[4] * g[i + 1] + m[8] * g[i + 2] + m[12], y = m[1] * g[i] + m[5] * g[i + 1] + m[9] * g[i + 2] + m[13];
      minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
  }
  return { minX, maxX, minY, maxY };
}

/** Where a laid-aside coat rests: standing on the bench seat, centred on the
 * backrest, its lower edge just behind the seat's front edge. */
export function restSpot(nook: Nook, item: Pick<BoardItem, 'snapshot'>) {
  const s = screen(nook), b = captureBounds(item), w = (b.maxX - b.minX) * UNIT;
  const left = (s.X(nook.backL) + s.X(nook.backR) - w) / 2;
  return { x: left - b.minX * UNIT, y: s.seatFront + b.minY * UNIT };
}

/** The wall clip: an additional scenery piece, not part of the lab's export.
 * It is fixed to the wall above the bench, left of the window. Its jaw grips
 * the gown's upper paper edge (her one-shoulder strap) at 2.12 m, so the gown
 * hangs upright with its hem just above the back rail. A resized or refolded
 * gown keeps that grip, and its hem goes where its length takes it. */
/** `lip` is how far the jaw stands above the paper edge; the rest of `jawH` bites over the paper. */
export const CLIP = { x: 285, gripM: 2.12, jawW: 24, jawH: 16, lip: 4, snap: 90 } as const;
export const clipGrip = () => ({ x: CLIP.x, y: GROUND_Y - CLIP.gripM * PX_PER_M });
/** The gown's highest paper edge in capture units: the middle of everything
 * within 0.02 units of its top. */
export function upperEdge(item: Pick<BoardItem, 'snapshot'>) {
  const s = item.snapshot as unknown as { geometries: { position: number[] }[]; parts: { geometry?: number; matrix: number[] }[] };
  const points: [number, number][] = [];
  for (const part of s.parts) {
    if (part.geometry == null) continue;
    const g = s.geometries[part.geometry].position, m = part.matrix;
    for (let i = 0; i < g.length; i += 3) points.push([m[0] * g[i] + m[4] * g[i + 1] + m[8] * g[i + 2] + m[12], m[1] * g[i] + m[5] * g[i + 1] + m[9] * g[i + 2] + m[13]]);
  }
  const top = Math.max(...points.map(p => p[1])), edge = points.filter(p => p[1] > top - .02).map(p => p[0]);
  return { x: (Math.min(...edge) + Math.max(...edge)) / 2, y: top };
}
/** Where the gown hangs: its upper edge in the clip's jaw. */
export function hangSpot(item: Pick<BoardItem, 'snapshot'>) {
  const grip = clipGrip(), e = upperEdge(item);
  return { x: grip.x - e.x * UNIT, y: grip.y + e.y * UNIT };
}
export const hanging = (at: { x: number; y: number }, item: Pick<BoardItem, 'snapshot'>) => {
  const h = hangSpot(item); return Math.abs(at.x - h.x) < .5 && Math.abs(at.y - h.y) < .5;
};
/** A gown released with its upper edge near the clip is hung there again. */
export function hangIfNear(at: { x: number; y: number }, item: Pick<BoardItem, 'snapshot'>) {
  const grip = clipGrip(), e = upperEdge(item), x = at.x + e.x * UNIT, y = at.y - e.y * UNIT;
  return Math.hypot(x - grip.x, y - grip.y) <= CLIP.snap ? hangSpot(item) : undefined;
}
/** True when a garment stands on the bench seat (as `rest` or `restSpot` leaves it). */
export function onBench(nook: Nook, at: { x: number; y: number }, item: Pick<BoardItem, 'snapshot'>) {
  const s = screen(nook), b = captureBounds(item), centre = at.x + (b.minX + b.maxX) / 2 * UNIT;
  return Math.abs(at.y - b.minY * UNIT - s.seatFront) < .5 && centre >= s.benchL && centre <= s.benchR;
}
/** Keep a resting garment on the seat after its capture changes: same centre,
 * lower edge back on the seat, still within the bench's ends. */
export function reseat(nook: Nook, at: { x: number; y: number }, old: Pick<BoardItem, 'snapshot'>, next: Pick<BoardItem, 'snapshot'>) {
  const s = screen(nook), a = captureBounds(old), b = captureBounds(next), centre = at.x + (a.minX + a.maxX) / 2 * UNIT;
  const half = Math.min((b.maxX - b.minX) / 2 * UNIT, (s.benchR - s.benchL) / 2), mid = clamp(centre, s.benchL + half, s.benchR - half);
  return { x: mid - (b.minX + b.maxX) / 2 * UNIT, y: s.seatFront + b.minY * UNIT };
}
/** How a set-aside garment is supported: hung on the clip, resting on the bench, or neither. */
export type Support = 'clip' | 'bench' | 'free';
export function support(nook: Nook, part: string, at: { x: number; y: number }, item: Pick<BoardItem, 'snapshot'>): Support {
  return part === 'gown' && hanging(at, item) ? 'clip' : onBench(nook, at, item) ? 'bench' : 'free';
}

/** Snap a garment released over the bench onto the seat; elsewhere it stays put. */
export function rest(nook: Nook, at: { x: number; y: number }, item: Pick<BoardItem, 'snapshot'>) {
  const s = screen(nook), b = captureBounds(item), bottom = at.y - b.minY * UNIT;
  const centre = at.x + (b.minX + b.maxX) / 2 * UNIT;
  if (centre < s.benchL - 40 || centre > s.benchR + 40 || Math.abs(bottom - s.seatFront) > 120) return at;
  const half = (b.maxX - b.minX) / 2 * UNIT, mid = clamp(centre, s.benchL + Math.min(half, (s.benchR - s.benchL) / 2), s.benchR - Math.min(half, (s.benchR - s.benchL) / 2));
  return { x: at.x + mid - centre, y: s.seatFront + b.minY * UNIT };
}

/** She stands on the floor clear of the bench (with 5 cm to spare), and can
 * step right until her painted edge is 9 cm behind the 10 cm wall return:
 * partly hidden by it, never out of the room. */
export const BENCH_CLEAR_M = .05, RETURN_REACH_M = .09;
export function walkLimits(nook: Nook, sil: Area): [number, number] {
  const s = screen(nook);
  return [s.benchR + BENCH_CLEAR_M * PX_PER_M - sil.minX * UNIT, s.returnL + RETURN_REACH_M * PX_PER_M - sil.maxX * UNIT];
}
export const walkTo = (nook: Nook, sil: Area, to: DollPlace): DollPlace => {
  const [lo, hi] = walkLimits(nook, sil); return { x: clamp(to.x, lo, Math.max(lo, hi)), depth: 0 };
};
/** The ticket's place on the wall: right of the window frame, above her shoulders. */
export const TICKET = { gap: .06, heightM: 1.62 } as const;
