import { captureScenery } from '../plum-stage/cutScenery';
import { scenicPaper } from '../atmosphere';
import { card, rect } from '../plum-stage/paperCards';
import type { Arrangement, Point } from '../plum-stage/units';
const cards = captureScenery(['snowfield', 'drift', 'young-tree', 'bare-tree']);
const DRIFT = { x: 770, y: 765, w: 370, h: 94 };
type Frame = typeof DRIFT;
function image(ctx: CanvasRenderingContext2D, kind: string, r: Frame, shadow = false) {
  ctx.save(); if (shadow) { ctx.shadowColor = '#25322d25'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; }
  ctx.drawImage(cards.get(kind)!.image, r.x, r.y, r.w, r.h); ctx.restore();
}
export function backdrop(ctx: CanvasRenderingContext2D, a: Arrangement) {
  rect(ctx, 0, 0, 1200, 900, '#cbd2cd');
  card(ctx, [[0, 670], [1200, 610], [1200, 900], [0, 900]], '#bbc7c2');
  scenicPaper(ctx, 'tracksStage');
  image(ctx, 'young-tree', { x: 210, y: 410, w: 115, h: 285 }, a.mode === 'stage');
  image(ctx, 'bare-tree', { x: 820, y: 160, w: 225, h: 555 }, a.mode === 'stage');
  image(ctx, 'snowfield', { x: 160, y: 677, w: 945, h: 172 }, a.mode === 'stage');
}
export function foreground(ctx: CanvasRenderingContext2D, a: Arrangement) { image(ctx, 'drift', DRIFT, a.mode === 'stage'); }
export function occludes(p: Point) {
  const c = cards.get('drift')!, x = Math.floor((p.x - DRIFT.x) / DRIFT.w * c.width), y = Math.floor((p.y - DRIFT.y) / DRIFT.h * c.height);
  return x >= 0 && y >= 0 && x < c.width && y < c.height && c.alpha[(y * c.width + x) * 4 + 3] > 24;
}
