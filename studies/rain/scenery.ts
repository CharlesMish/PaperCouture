import { captureScenery } from '../plum-stage/cutScenery';
import { scenicPaper } from '../atmosphere';
import { card, rect } from '../plum-stage/paperCards';
import type { Arrangement, Point } from '../plum-stage/units';

let cards: ReturnType<typeof captureScenery>;
export function prepareScenery() { cards = captureScenery(['doorway', 'pavement', 'puddle', 'planter']); }
const DOOR = { x: 210, y: 110, w: 270, h: 605 };
export const PLANTER = { x: 890, y: 738, w: 195, h: 100 };
function image(ctx: CanvasRenderingContext2D, kind: string, r: { x: number; y: number; w: number; h: number }, shadow = false) {
  ctx.save(); if (shadow) { ctx.shadowColor = '#33372b25'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 3; ctx.shadowOffsetY = 4; }
  ctx.drawImage(cards.get(kind)!.image, r.x, r.y, r.w, r.h); ctx.restore();
}
function alphaAt(kind: string, p: Point, r: { x: number; y: number; w: number; h: number }) {
  const c = cards.get(kind)!, x = Math.floor((p.x - r.x) / r.w * c.width), y = Math.floor((p.y - r.y) / r.h * c.height);
  return x >= 0 && y >= 0 && x < c.width && y < c.height && c.alpha[(y * c.width + x) * 4 + 3] > 24;
}
export function backdrop(ctx: CanvasRenderingContext2D, a: Arrangement) {
  rect(ctx, 0, 0, 1200, 900, '#e8e5d9');
  card(ctx, [[0, 680], [1200, 635], [1200, 900], [0, 900]], '#c8ccc3');
  scenicPaper(ctx, 'rainDiorama');
  image(ctx, 'pavement', { x: 170, y: 659, w: 870, h: 175 });
  image(ctx, 'puddle', { x: 470, y: 756, w: 355, h: 65 });
  if (a.mode === 'stage') {
    // A shallow return and threshold make the existing doorway stand off the back wall.
    card(ctx, [[480, 140], [502, 160], [502, 717], [480, 715]], '#919d96', 1);
    card(ctx, [[228, 715], [480, 715], [502, 733], [218, 733]], '#abb1a8', 1);
  }
  image(ctx, 'doorway', DOOR, a.mode === 'stage');
}
export function foreground(ctx: CanvasRenderingContext2D, a: Arrangement) {
  if (a.mode === 'stage' && a.doll.depth > .92) {
    // Only the narrow right return stands before her; the hand and grip stay clear.
    card(ctx, [[480, 140], [502, 160], [502, 717], [480, 715]], '#919d96', 1);
  }
  image(ctx, 'planter', PLANTER, a.mode === 'stage');
}
export function occludes(p: Point, a: Arrangement) {
  if (alphaAt('planter', p, PLANTER)) return true;
  if (a.mode !== 'stage' || a.doll.depth <= .92) return false;
  const top = 140 + (p.x - 480) * 20 / 22, bottom = 715 + (p.x - 480) * 2 / 22;
  return p.x >= 480 && p.x <= 502 && p.y >= top && p.y <= bottom;
}
