import { clamp, UNIT, type Area, type DollPlace, type Mode } from '../plum-stage/units';

/** Plum Blossom at the garden gate: one shared scale and ground line.
 *
 * The gate is Diorama Lab's exported sage open gate (see PROVENANCE.md), two
 * registered SVG layers on one canvas. Those layers stand on a single paper
 * plane at `GATE.depth`. There, the doll's projected scale and sole line define
 * the gate's pixels per metre and ground: her measured crown-to-sole height is
 * the lab's 1.75 m figure module. Nothing about the gate is redrawn. */
export const SAVE_KEY = 'paper-couture:gate-study:1';
export const GATE = { x: 560, depth: .4, band: .06 } as const;
export const GROUND = 815, RECEDE = .14, MODULE_M = 1.75, MARGIN_M = .03;
/** Walkable stone: a narrow path in front, a wider landing beyond the gate. */
export const PATH_HALF = 48, LANDING_HALF = 200;
export const LOOSE_AREA: Area = { minX: 150, maxX: 1085, minY: 260, maxY: 760 };
export const depthTravel = (mode: Mode) => mode === 'stage' ? 105 : 45;
/** The flat view keeps her at the gate plane's size wherever she walks. */
export const scaleAt = (mode: Mode, depth: number) => 1 / (1 + RECEDE * (mode === 'stage' ? depth : GATE.depth));
export const groundAt = (mode: Mode, depth: number) => GROUND - depthTravel(mode) * depth;
export interface Figure { crown: number; sole: number }
export const pxPerMetre = (fig: Figure, mode: Mode, depth: number) => UNIT * scaleAt(mode, depth) * (fig.crown - fig.sole) / MODULE_M;

export interface Registration {
  width: number; height: number; groundY: number; craftScale: number;
  /** Inner faces of the posts, underside of the lintel, in SVG units. */
  openL: number; openR: number; clearTop: number; centre: number;
}
const number = (s: string, name: string) => {
  const m = s.match(new RegExp(`\\s${name}="([-\\d.]+)"`)); if (!m) throw new Error(`Gate SVG lacks ${name}`);
  return Number(m[1]);
};
function root(svg: string) {
  const tag = svg.match(/<svg\b[^>]*>/)?.[0]; if (!tag) throw new Error('Not an SVG');
  const box = tag.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); if (!box) throw new Error('Gate SVG lacks its viewBox');
  return { width: Number(box[1]), height: Number(box[2]), groundY: number(tag, 'data-ground-y'), craftScale: number(tag, 'data-craft-scale') };
}
/** Read the lab's own registration. Both layers must share canvas, scale and
 * ground line; they are then drawn with one transform and never nudged. */
export function register(background: string, foreground: string): Registration {
  const back = root(background), front = root(foreground);
  for (const key of ['width', 'height', 'groundY', 'craftScale'] as const)
    if (back[key] !== front[key]) throw new Error(`Gate layers disagree on ${key}`);
  const posts = [...background.matchAll(/<rect\b[^>]*data-part="post"[^>]*>/g)].map(m => ({ x: number(m[0], 'x'), y: number(m[0], 'y'), w: number(m[0], 'width') }))
    .sort((a, b) => a.x - b.x);
  if (posts.length !== 2) throw new Error('Expected two gate posts');
  const openL = posts[0].x + posts[0].w, openR = posts[1].x;
  return { ...back, openL, openR, clearTop: Math.max(posts[0].y, posts[1].y), centre: (openL + openR) / 2 };
}
export const metres = (reg: Registration, units: number) => units * reg.craftScale / 1000;

/** Where the gate layers are drawn for a view: one transform for both. */
export function gatePlacement(reg: Registration, fig: Figure, mode: Mode) {
  const k = pxPerMetre(fig, mode, GATE.depth) * reg.craftScale / 1000;
  return { k, x: GATE.x - reg.centre * k, y: groundAt(mode, GATE.depth) - reg.groundY * k, w: reg.width * k, h: reg.height * k };
}

/** Doll positions whose rendered silhouette clears both posts and the lintel
 * at the gate plane, or undefined when the dressed card cannot pass. `sil` is
 * the actual painted card in board units (hair, hands, shoes and garments). */
export function passRange(reg: Registration, fig: Figure, sil: Area): [number, number] | undefined {
  // Within the gateway band she may stand a little nearer, so a little larger;
  // size her at the band's near edge so every depth in it keeps the margin.
  const ppm = pxPerMetre(fig, 'stage', GATE.depth), perUnit = UNIT * scaleAt('stage', GATE.depth - GATE.band);
  const edge = (u: number) => GATE.x + metres(reg, u - reg.centre) * ppm, margin = MARGIN_M * ppm;
  const lo = edge(reg.openL) + margin - sil.minX * perUnit, hi = edge(reg.openR) - margin - sil.maxX * perUnit;
  const crownM = (sil.maxY - fig.sole) / (fig.crown - fig.sole) * MODULE_M;
  if (lo > hi || crownM > metres(reg, reg.groundY - reg.clearTop) - MARGIN_M) return;
  return [lo, hi];
}
/** -1 on the path in front, 0 within the opening, 1 on the landing beyond. */
export const side = (depth: number) => depth < GATE.depth - GATE.band ? -1 : depth > GATE.depth + GATE.band ? 1 : 0;
export const behind = (depth: number) => depth > GATE.depth;
const onStone = (x: number, s: number) => s < 0 ? clamp(x, GATE.x - PATH_HALF, GATE.x + PATH_HALF) : clamp(x, GATE.x - LANDING_HALF, GATE.x + LANDING_HALF);

/** Bound one step. She can only change sides, or stand in the opening, where
 * her dressed silhouette fits; otherwise she stops at the gate. */
export function walkStep(from: DollPlace, to: DollPlace, pass: [number, number] | undefined): DollPlace {
  let depth = clamp(to.depth, 0, 1), x = to.x;
  const was = side(from.depth), next = side(depth);
  if (next === 0 || (was !== 0 && next !== was)) {
    if (!pass) {
      const stay = was > 0 ? 1 : -1;
      depth = stay > 0 ? GATE.depth + GATE.band + .001 : GATE.depth - GATE.band - .001;
      return { x: onStone(x, stay), depth };
    }
    x = clamp(x, pass[0], pass[1]);
  }
  return { x: next === 0 ? x : onStone(x, next), depth };
}
/** Coarse bounds for loading a saved arrangement (the pass was checked then). */
export const storedDoll = (d: DollPlace): DollPlace => {
  const depth = clamp(d.depth, 0, 1), s = side(depth);
  return { x: s === 0 ? clamp(d.x, GATE.x - LANDING_HALF, GATE.x + LANDING_HALF) : onStone(d.x, s), depth };
};
export const LAY_SPOTS = { top: { x: 1075, y: 330 }, skirt: { x: 1075, y: 690 }, capelet: { x: 1068, y: 520 } };
