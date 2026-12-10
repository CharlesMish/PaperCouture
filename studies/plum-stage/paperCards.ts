import { H, W } from './garments';

/** Seeded paper grain and cut-card fills shared by the Plum stage studies. */
export type XY = readonly [number, number];
export const grain = document.createElement('canvas'); grain.width = grain.height = 256;
const g = grain.getContext('2d')!;
let seed = 7421;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; }
for (let i = 0; i < 4500; i++) {
  const x = random() * 256, y = random() * 256;
  g.strokeStyle = random() > .45 ? 'rgba(255,255,242,.15)' : 'rgba(55,52,42,.055)';
  g.lineWidth = .4 + random() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 4 - 2, y + random() * 3); g.stroke();
}
export function polygon(ctx: CanvasRenderingContext2D, points: readonly XY[]) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
}
export function card(ctx: CanvasRenderingContext2D, points: readonly XY[], colour: string, depth = 0) {
  ctx.save(); polygon(ctx, points); ctx.fillStyle = colour;
  if (depth) { ctx.shadowColor = 'rgba(40,40,31,.15)'; ctx.shadowBlur = depth * 2; ctx.shadowOffsetX = depth; ctx.shadowOffsetY = depth * 1.5; }
  ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip(); ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
  ctx.fillRect(0, 0, W, H); ctx.restore();
}
export function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, shadow = 0) {
  card(ctx, [[x,y],[x+w,y],[x+w,y+h],[x,y+h]], colour, shadow);
}
export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colour: string) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill();
}

export function contact(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save(); ctx.filter='blur(5px)'; ellipse(ctx,x+5,y+3,76*scale,10*scale,'rgba(48,55,42,.15)');ctx.restore();
}
