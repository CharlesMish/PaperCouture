import * as THREE from 'three';
import { scenicPaper } from '../atmosphere';
import backgroundSvg from './open-waiting/open-background.svg?raw';
import foregroundSvg from './open-waiting/open-foreground.svg?raw';
import { makeScenery, SCENERY_SHAPES } from '../../src/board/scenery';
import { H, W, UNIT, type Mode } from '../plum-stage/units';
import { grain } from '../plum-stage/paperCards';
import { CLIP, GROUND_Y, PX_PER_M, TICKET, clipGrip, placement, register, screen } from './model';

export const nook = register(backgroundSvg, foregroundSvg);
/** The background export holds the wall and window, then the bench back over
 * them. Drawing those two runs separately, from the same file and transform,
 * lets a gown hung on the wall sit between them. Nothing in the file changes. */
const BENCH_BACK = ['rear-leg', 'back-post', 'top-rail', 'lower-rail', 'slat'];
const only = (svg: string, keep: (part: string) => boolean) =>
  svg.replace(/<rect\b[^>]*data-part="([a-z-]+)"[^>]*\/>/g, (tag, part: string) => keep(part) ? tag : '');
const wallSvg = only(backgroundSvg, part => !BENCH_BACK.includes(part));
const benchSvg = only(backgroundSvg, part => BENCH_BACK.includes(part));
async function image(svg: string) {
  const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode(); return img;
}
interface Layer { picture: HTMLCanvasElement; mask?: Uint8ClampedArray }
const layers = new Map<string, Layer>();
let ticket: { image: HTMLCanvasElement; x: number; y: number; w: number; h: number; pin: { x: number; y: number } } | undefined;

/** One cut layer on the shared transform. Adaptation, documented in README:
 * the workshop's seeded paper grain on each cut, and a soft card shadow in the
 * shallow stage. Shapes, colours and registration are the lab's. */
function cut(svg: HTMLImageElement, mode: Mode, mask: boolean): Layer {
  const at = placement(nook), picture = document.createElement('canvas'); picture.width = W; picture.height = H;
  const raw = document.createElement('canvas'); raw.width = W; raw.height = H;
  const r = raw.getContext('2d', { willReadFrequently: true })!; r.drawImage(svg, at.x, at.y, at.w, at.h);
  let alpha: Uint8ClampedArray | undefined;
  if (mask) { const data = r.getImageData(0, 0, W, H).data; alpha = new Uint8ClampedArray(W * H); for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3] > 128 ? 1 : 0; }
  r.globalCompositeOperation = 'source-atop'; r.fillStyle = r.createPattern(grain, 'repeat')!; r.fillRect(0, 0, W, H);
  const p = picture.getContext('2d')!; p.save();
  if (mode === 'stage') { p.shadowColor = 'rgba(40,36,28,.15)'; p.shadowBlur = 5; p.shadowOffsetX = 2.5; p.shadowOffsetY = 3; }
  p.drawImage(raw, 0, 0); p.restore();
  return { picture, mask: alpha };
}

/** The workshop's own recital ticket: the same outline, tilt and printed face,
 * rendered once from its scenery mesh at the stage's scale. */
function renderTicket() {
  const shape = SCENERY_SHAPES.ticket, pad = .04, ppu = 400;
  const w = shape.maxX - shape.minX + 2 * pad, h = shape.maxY - shape.minY + 2 * pad;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(Math.round(w * ppu), Math.round(h * ppu)); renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(), card = makeScenery('ticket');
  scene.add(new THREE.HemisphereLight('#fff6ea', '#8f877a', 1.65)); const key = new THREE.DirectionalLight('#fff9ef', 1.6); key.position.set(-1, 1.4, 12); scene.add(key, card);
  const cx = (shape.minX + shape.maxX) / 2, cy = (shape.minY + shape.maxY) / 2;
  const camera = new THREE.OrthographicCamera(cx - w / 2, cx + w / 2, cy + h / 2, cy - h / 2, .1, 30); camera.position.set(0, 0, 12);
  renderer.render(scene, camera);
  const copy = document.createElement('canvas'); copy.width = renderer.domElement.width; copy.height = renderer.domElement.height;
  copy.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
  renderer.dispose(); card.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  const s = screen(nook), centreX = s.windowR + TICKET.gap * PX_PER_M + (cx - shape.minX + pad) * UNIT, centreY = GROUND_Y - TICKET.heightM * PX_PER_M;
  return { image: copy, x: centreX - w / 2 * UNIT, y: centreY - h / 2 * UNIT, w: w * UNIT, h: h * UNIT,
    pin: { x: centreX + (shape.pin[0] - cx) * UNIT, y: centreY - (shape.pin[1] - cy) * UNIT } };
}

/** Decode the room layers and render the ticket before the study draws. */
export async function prepareRoom() {
  const [wall, bench, front] = [await image(wallSvg), await image(benchSvg), await image(foregroundSvg)];
  for (const mode of ['flat', 'stage'] as const) {
    layers.set(`wall-${mode}`, cut(wall, mode, false)); layers.set(`bench-${mode}`, cut(bench, mode, true));
    layers.set(`front-${mode}`, cut(front, mode, true));
  }
  ticket = renderTicket(); clip = makeClip();
}
export const ticketPlace = () => ({ x: ticket!.x, y: ticket!.y, w: ticket!.w, h: ticket!.h, pin: ticket!.pin });

/** The wall and window, with the ticket pinned to the wall. */
export function room(ctx: CanvasRenderingContext2D, mode: Mode) {
  ctx.fillStyle = '#efebe0'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(layers.get(`wall-${mode}`)!.picture, 0, 0);
  scenicPaper(ctx, 'recitalStudy');
  const t = ticket!; ctx.save();
  ctx.shadowColor = 'rgba(40,36,28,.18)'; ctx.shadowBlur = 3; ctx.shadowOffsetX = 1.5; ctx.shadowOffsetY = 2;
  ctx.drawImage(t.image, t.x, t.y, t.w, t.h); ctx.restore();
  // A brass pin through the stub beside the tear, as on the workshop board.
  ctx.save(); ctx.fillStyle = '#b08a3e'; ctx.strokeStyle = '#6d5326'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(t.pin.x, t.pin.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
}
/** The bench back: rear legs, posts, rails and slats, in front of the wall. */
export function benchBack(ctx: CanvasRenderingContext2D, mode: Mode) { ctx.drawImage(layers.get(`bench-${mode}`)!.picture, 0, 0); }
export const benchBackAt = (x: number, y: number, mode: Mode) => maskAt(layers.get(`bench-${mode}`)!.mask!, x, y);

/** The wall clip: this study's own small scenery piece, not a lab export. A
 * brass spring clip on a pin in the wall, its jaw over the gown's upper edge. */
let clip: { picture: HTMLCanvasElement; mask: Uint8ClampedArray } | undefined;
function makeClip() {
  const picture = document.createElement('canvas'); picture.width = W; picture.height = H;
  const c = picture.getContext('2d', { willReadFrequently: true })!, g = clipGrip(), top = g.y - CLIP.lip;
  const jaw = (inset: number, y: number, h: number) => { c.beginPath(); c.moveTo(g.x - CLIP.jawW / 2 + inset, y); c.lineTo(g.x + CLIP.jawW / 2 - inset, y);
    c.lineTo(g.x + CLIP.jawW / 2 - inset - 2, y + h); c.lineTo(g.x - CLIP.jawW / 2 + inset + 2, y + h); c.closePath(); };
  c.lineJoin = 'round';
  // Wire handles above the jaw, then the pin that holds the clip to the wall.
  c.strokeStyle = '#6d5326'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(g.x - 7, top + 1); c.quadraticCurveTo(g.x - 9, top - 13, g.x, top - 14); c.quadraticCurveTo(g.x + 9, top - 13, g.x + 7, top + 1); c.stroke();
  c.fillStyle = '#4a3d2a'; c.beginPath(); c.arc(g.x, top - 14, 2.6, 0, Math.PI * 2); c.fill();
  // The brass jaw, biting the paper's upper edge.
  c.fillStyle = '#c29a4a'; c.strokeStyle = '#6d5326'; c.lineWidth = 1.2; jaw(0, top, CLIP.jawH); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,240,200,.45)'; jaw(3, top + 2, 3); c.fill();
  c.strokeStyle = 'rgba(80,60,30,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(g.x - CLIP.jawW / 2 + 3, top + CLIP.jawH - 4); c.lineTo(g.x + CLIP.jawW / 2 - 3, top + CLIP.jawH - 4); c.stroke();
  const data = c.getImageData(0, 0, W, H).data, mask = new Uint8ClampedArray(W * H);
  for (let i = 0; i < mask.length; i++) mask[i] = data[i * 4 + 3] > 128 ? 1 : 0;
  return { picture, mask };
}
export function drawClip(ctx: CanvasRenderingContext2D, mode: Mode) {
  ctx.save(); if (mode === 'stage') { ctx.shadowColor = 'rgba(40,36,28,.22)'; ctx.shadowBlur = 2.5; ctx.shadowOffsetX = 1.2; ctx.shadowOffsetY = 1.8; }
  ctx.drawImage(clip!.picture, 0, 0); ctx.restore();
}
export const clipAt = (x: number, y: number) => maskAt(clip!.mask, x, y);
const maskAt = (mask: Uint8ClampedArray, x: number, y: number) => {
  const px = Math.floor(x), py = Math.floor(y); return px >= 0 && px < W && py >= 0 && py < H && mask[py * W + px] === 1;
};

/** Seat, front legs and the wall return. */
export function front(ctx: CanvasRenderingContext2D, mode: Mode) {
  ctx.drawImage(layers.get(`front-${mode}`)!.picture, 0, 0);
  // In the golden-hour setting the curtain wraps the side return. Restrict
  // this finish to the kit's return, inside its 6 mm outer margin. Its
  // silhouette and hit mask stay exactly those of the original room.
  const { returnL, X, Y } = screen(nook);
  ctx.save(); ctx.beginPath();
  ctx.rect(returnL, Y(6), X(nook.width - 6) - returnL, GROUND_Y - Y(6)); ctx.clip();
  scenicPaper(ctx, 'recitalStudy');
  ctx.restore();
}
export const frontAt = (x: number, y: number, mode: Mode) => maskAt(layers.get(`front-${mode}`)!.mask!, x, y);
