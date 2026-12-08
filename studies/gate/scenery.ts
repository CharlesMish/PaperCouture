import backgroundSvg from './sage-open-gate/garden-gate-background.svg?raw';
import foregroundSvg from './sage-open-gate/garden-gate-foreground.svg?raw';
import { H, W, type Mode } from '../plum-stage/units';
import { card, grain, type XY } from '../plum-stage/paperCards';
import { GATE, LANDING_HALF, PATH_HALF, gatePlacement, groundAt, register, type Figure } from './model';

export const registration = register(backgroundSvg, foregroundSvg);
async function image(svg: string) {
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode(); return img;
}
let layers: { back: HTMLImageElement; front: HTMLImageElement } | undefined;
/** Decode the two exported layers before the study starts drawing. */
export async function loadGate() { layers = { back: await image(backgroundSvg), front: await image(foregroundSvg) }; }

interface Drawn { picture: HTMLCanvasElement; mask: Uint8ClampedArray }
const drawn = new Map<Mode, Drawn>();
/** Both exported layers on one transform (shared canvas, scale and ground).
 * Adaptation, documented in README: each cut is given the workshop's paper
 * grain, and in the shallow stage a soft card shadow. Shapes, colours and
 * registration are the lab's. Picking uses the same cut edges, not shadows. */
function gate(mode: Mode, fig: Figure): Drawn {
  const cached = drawn.get(mode); if (cached) return cached;
  if (!layers) throw new Error('Gate layers are not loaded');
  const at = gatePlacement(registration, fig, mode);
  const picture = document.createElement('canvas'); picture.width = W; picture.height = H;
  const p = picture.getContext('2d')!;
  const plain = document.createElement('canvas'); plain.width = W; plain.height = H;
  const m = plain.getContext('2d', { willReadFrequently: true })!;
  for (const layer of [layers.back, layers.front]) {
    const cut = document.createElement('canvas'); cut.width = W; cut.height = H;
    const c = cut.getContext('2d')!; c.drawImage(layer, at.x, at.y, at.w, at.h);
    m.drawImage(cut, 0, 0);
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = c.createPattern(grain, 'repeat')!; c.fillRect(0, 0, W, H);
    p.save();
    if (mode === 'stage') { p.shadowColor = 'rgba(40,40,31,.16)'; p.shadowBlur = 5; p.shadowOffsetX = 2.5; p.shadowOffsetY = 3.5; }
    p.drawImage(cut, 0, 0); p.restore();
  }
  const data = m.getImageData(0, 0, W, H).data, mask = new Uint8ClampedArray(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 128 ? 1 : 0;
  const result = { picture, mask }; drawn.set(mode, result); return result;
}
export function drawGate(ctx: CanvasRenderingContext2D, mode: Mode, fig: Figure) { ctx.drawImage(gate(mode, fig).picture, 0, 0); }
/** True where a cut of the gate is drawn in this view. */
export function gateAt(x: number, y: number, mode: Mode, fig: Figure) {
  const px = Math.floor(x), py = Math.floor(y);
  return px >= 0 && px < W && py >= 0 && py < H && gate(mode, fig).mask[py * W + px] === 1;
}

/** Quiet felt ground and a short stone path. The path is laid in the same
 * depth coordinates as her walk, so her soles always meet stone. */
export function ground(ctx: CanvasRenderingContext2D, mode: Mode) {
  ctx.fillStyle = '#e9e6db'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = ctx.createPattern(grain, 'repeat')!; ctx.fillRect(0, 0, W, H);
  const far = groundAt(mode, 1.35), near = groundAt(mode, .2), shadow = mode === 'stage';
  card(ctx, [[0, far + 8], [170, far - 6], [420, far + 4], [700, far - 8], [960, far + 3], [1200, far - 4], [1200, H], [0, H]], '#cdd0bf');
  card(ctx, [[0, near - 18], [230, near - 30], [520, near - 22], [860, near - 34], [1200, near - 20], [1200, H], [0, H]], '#c3c7b3', shadow ? 1.5 : 0);
  // A little moss at the margins only, never where the clothes are judged.
  card(ctx, [[18, near + 40], [62, near + 10], [128, near + 18], [150, near + 52], [96, near + 70], [34, near + 66]], '#aab39c');
  card(ctx, [[1104, near + 56], [1140, near + 28], [1188, near + 30], [1200, near + 70], [1150, near + 84]], '#a4ae96');
  path(ctx, mode);
}
const row = (mode: Mode, d: number) => groundAt(mode, d);
function path(ctx: CanvasRenderingContext2D, mode: Mode) {
  const x = GATE.x, shade = mode === 'stage' ? 1.2 : 0;
  const pathHalf = PATH_HALF + 74, landingHalf = LANDING_HALF + 66;
  // Joint bed first, then flagstones; feet within the walk bounds land on it.
  const front = row(mode, -.95), threshold = row(mode, GATE.depth), back = row(mode, 1.1);
  card(ctx, [[x - pathHalf - 10, front], [x - pathHalf, threshold], [x + pathHalf, threshold], [x + pathHalf + 10, front]], '#aeb0a3');
  card(ctx, [[x - landingHalf, threshold + 4], [x - landingHalf + 18, back], [x + landingHalf - 18, back], [x + landingHalf, threshold + 4]], '#b2b3a7', shade);
  const stones: [number, number, number, number, string][] = [
    // [left, right, near depth, far depth, colour] as offsets from the gate centre.
    [-118, -6, -.95, -.5, '#c9c9bd'], [2, 126, -.95, -.58, '#c2c3b7'],
    [-112, 18, -.45, -.08, '#c6c7bb'], [26, 120, -.52, -.12, '#cbcbbf'],
    [-108, -14, -.03, .36, '#c0c2b6'], [-6, 116, -.06, .37, '#c8c8bc'],
    [-258, -120, .44, .75, '#c4c5b9'], [-112, 16, .43, .7, '#cacabe'], [24, 140, .44, .73, '#c3c4b8'], [148, 260, .45, .76, '#c7c8bc'],
    [-250, -64, .79, 1.08, '#c8c9bd'], [-56, 92, .78, 1.06, '#c1c3b7'], [100, 250, .8, 1.08, '#c6c6ba'],
  ];
  for (const [l, r, dn, df, colour] of stones) {
    const yn = row(mode, dn) - 1.5, yf = row(mode, df) + 1.5, lean = (r - l) * .03;
    const points: XY[] = [[x + l + 3, yn], [x + l + lean, yf], [x + r - lean, yf], [x + r - 2, yn]];
    card(ctx, points, colour, mode === 'stage' ? .8 : 0);
  }
}
