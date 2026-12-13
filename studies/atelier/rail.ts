import { UNIT, type Point, type Arrangement } from '../plum-stage/units';
import type { PaperDoll } from '../plum-stage/paperDoll';

export type Rail = { part: string; kind: 'pavilion' | 'shop'; x: number; y: number };
export const pavilionRail: Rail = { kind: 'pavilion', part: 'capelet', x: 933, y: 360 };
export const shopRail: Rail = { kind: 'shop', part: 'under', x: 1022, y: 457 };

// The clip holds the actual top edge. Positions alone encode a hanging piece,
// so the old arrangement, Refold and Lookbook formats all still work.
export function railPoint(r: Rail, paper: PaperDoll) {
  return { x: r.x, y: r.y + paper.bounds.get(r.part)!.max.y * UNIT };
}
export function nearRail(r: Rail, a: Arrangement, paper: PaperDoll, reach = 0.01) {
  if (a.worn[r.part]) return false;
  const at = a.loose[r.part],
    goal = railPoint(r, paper);
  return Math.hypot(at.x - goal.x, at.y - goal.y) <= reach;
}
function jaws(r: Rail, paper: PaperDoll) {
  if (r.kind === 'pavilion') return [0];
  const box = paper.bounds.get(r.part)!;
  const d = Math.min(43, (box.max.x - box.min.x) * UNIT * 0.17);
  return [-d, d];
}
export function clipHit(r: Rail, paper: PaperDoll, p: Point) {
  return p.y >= r.y - 9 && p.y <= r.y + 12 && jaws(r, paper).some((x) => Math.abs(p.x - r.x - x) <= 10);
}
const rail = '#71543d',
  gold = '#ce9644',
  brass = '#8e5d2a',
  shine = '#ffdf95';

export function drawRail(g: CanvasRenderingContext2D, r: Rail, paper: PaperDoll, front = false) {
  const plum = r.kind === 'pavilion',
    { x, y } = r;
  g.save();
  g.translate(x, y);
  function line(c: string, w: number, ...pts: [number, number][]) {
    g.beginPath();
    g.lineWidth = w;
    g.strokeStyle = c;
    g.moveTo(...pts[0]);
    for (const pt of pts.slice(1)) g.lineTo(...pt);
    g.stroke();
  }
  function box(c: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }
  function pin(c: string, x: number, y: number, r: number) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 2 * Math.PI);
    g.fill();
  }
  function jaw(a: number) {
    if (!front) {
      line(rail, 4, [a, -24], [a, 5]);
      return;
    }
    box('#51291450', a - 10, -6, 22, 21);
    box(brass, a - 10, -9, 20, 21);
    box(gold, a - 9, -8, 18, 15);
    box(shine, a - 8, -8, 16, 3);
    pin(brass, a, 0, 3);
    pin(shine, a - 1, -1, 1.8);
  }
  if (front) {
    for (const offset of jaws(r, paper)) jaw(offset);
    g.restore();
    return;
  }
  if (plum) {
    const ax = 762 - x;
    line(rail, 9, [ax, 28], [ax + 55, -50]);
    line('#bf9a66', 4, [ax, 23], [ax + 53, -50]);
    box(rail, ax - 6, -57, 53 - ax, 12);
    box('#c09b63', ax - 6, -57, 54 - ax, 6);
    box('#594437', ax - 9, -66, 18, 32);
    box(gold, ax - 6, -63, 12, 26);
    pin(brass, ax, -53, 3);
    pin(rail, 53, -51, 9);
    pin(gold, 52, -53, 6);
    line(rail, 4, [-7, -49], [0, -26], [7, -49]);
    line(shine, 2, [-6, -49], [0, -27]);
    jaw(0);
  } else {
    for (const a of [-91, 91]) {
      line(rail, 6, [a, 354 - y], [a, -25]);
      line(gold, 2, [a - 1, 354 - y], [a - 1, -25]);
    }
    box('#402922', -110, -32, 220, 11);
    box('#9a633f', -110, -32, 220, 6);
    box('#d1a062', -110, -32, 220, 2);
    for (const a of [-110, 110]) pin(gold, a, -27, 6);
    for (const offset of jaws(r, paper)) jaw(offset);
  }
  g.restore();
}
