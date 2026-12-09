import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  PX_PER_M, GROUND_Y, BENCH_CLEAR_M, RETURN_REACH_M, CLIP, captureBounds, metres, placement, register, rest, restSpot, screen, walkLimits, walkTo,
  clipGrip, upperEdge, hangSpot, hanging, hangIfNear,
} from '../studies/recital/model';
import { resizeSnapshot } from '../src/board/snapshot';
import { UNIT } from '../studies/plum-stage/units';

// Before the Recital: the waiting room study uses Diorama Lab's corrected open
// waiting exports unchanged, on one scale with the recital doll and her actual
// garments. Browser behaviour: scripts/check-recital-room-browser.cjs.
const dir = new URL('../studies/recital/open-waiting/', import.meta.url);
const back = readFileSync(new URL('open-background.svg', dir), 'utf8');
const front = readFileSync(new URL('open-foreground.svg', dir), 'utf8');
const provenance = readFileSync(new URL('PROVENANCE.md', dir), 'utf8');
for (const [name, text] of [['open-background.svg', back], ['open-foreground.svg', front]]) {
  const hash = createHash('sha256').update(text).digest('hex');
  assert.ok(provenance.includes(`${hash}  ${name}`), `${name} matches its recorded export (${hash})`);
}
assert.ok(provenance.includes('31ca4e548497d6bfb30f706b638e135140121ec0'), 'provenance names the corrected asset commit');

const nook = register(back, front), m = (u: number) => metres(nook, u);
assert.equal(nook.craftScale, 12); assert.equal(nook.groundY, 218.5);
// The corrected export: the wall first, then the whole bench back above it.
const order = [...back.matchAll(/data-part="([a-z-]+)"/g)].map(x => x[1]);
for (const part of ['rear-leg', 'back-post', 'top-rail', 'lower-rail', 'slat']) assert.ok(order.indexOf(part) > order.indexOf('wall-face'), `${part} is drawn over the wall`);
assert.throws(() => register(back.replace('data-part="wall-face"', 'data-part="wall-x"').replace('data-part="rear-leg"', 'data-part="wall-face"'), front), /wall|bench/);
assert.throws(() => register(back, front.replace('data-ground-y="218.5"', 'data-ground-y="210"')), /groundY/);
// The lab's proportions, read from the files.
assert.ok(Math.abs(m(nook.benchR - nook.benchL) - 1.35) < 1e-3, 'bench 1.35 m long');
assert.ok(Math.abs(m(nook.groundY - nook.seatTop) - .45) < 1e-3, 'seat 0.45 m high');
assert.ok(Math.abs(m(nook.groundY - nook.backTop) - .93) < 1e-3, 'back rail 0.93 m high');
assert.ok(Math.abs(m(nook.windowR - nook.windowL) - .82) < 1e-3, 'window 0.82 m wide over its frame');
assert.ok(nook.windowL < nook.benchR && nook.windowR > nook.benchR, 'the window is shifted toward the bench');

// One scale: her cut-card figure (3.375 units) is the lab's 1.75 m module,
// and the room's metre is the same, at the shared stage's scale 1.
assert.ok(Math.abs(PX_PER_M - 148 * 3.375 / 1.75) < 1e-9);
const at = placement(nook), s = screen(nook);
assert.ok(Math.abs(at.y + nook.groundY * at.k - GROUND_Y) < 1e-9, 'room ground line on the study ground');
assert.ok(Math.abs(at.k - PX_PER_M * 12 / 1000) < 1e-12);
assert.ok(at.x > 0 && at.x + at.w < 1200 && at.y > 0 && at.y + at.h < 900, 'whole room in the picture');

// Resting and hanging, from the recital board's actual captures.
const board = JSON.parse(readFileSync(new URL('../src/scenes/before-the-recital.board.json', import.meta.url), 'utf8'));
const [gown, coat] = board.items;
assert.equal(gown.foldRecipe.gown, 'print'); assert.equal(coat.foldRecipe.coat, 'print');
const extent = (item: typeof gown, at: { x: number; y: number }) => {
  const b = captureBounds(item);
  return { left: at.x + b.minX * UNIT, right: at.x + b.maxX * UNIT, bottom: at.y - b.minY * UNIT, top: at.y - b.maxY * UNIT, widthM: (b.maxX - b.minX) * UNIT / PX_PER_M, heightM: (b.maxY - b.minY) * UNIT / PX_PER_M };
};
const c1 = extent(coat, restSpot(nook, coat));
assert.ok(Math.abs(c1.widthM - .91) < .01 && Math.abs(c1.heightM - .94) < .01, 'coat folds to 0.91 × 0.94 m');
assert.ok(Math.abs(c1.bottom - s.seatFront) < 1e-9, 'the coat rests on the seat, just behind its front edge');
assert.ok(c1.left >= s.X(nook.backL) - 1e-9 && c1.right <= s.X(nook.backR) + 1e-9, 'centred on the backrest');
// The wall clip holds the gown by its upper paper edge, its one-shoulder strap.
const grip = clipGrip(), edge = upperEdge(gown), hung = hangSpot(gown), g1 = extent(gown, hung);
assert.ok(Math.abs(g1.widthM - .61) < .01 && Math.abs(g1.heightM - 1.13) < .01, 'gown folds to 0.61 × 1.13 m');
assert.ok(edge.x > .2 && edge.x < .45, 'its upper edge is the shoulder strap');
assert.ok(Math.abs(hung.x + edge.x * UNIT - grip.x) < 1e-9 && Math.abs(hung.y - edge.y * UNIT - grip.y) < 1e-9, 'strap in the jaw');
assert.ok(Math.abs((GROUND_Y - grip.y) / PX_PER_M - CLIP.gripM) < 1e-9);
assert.ok(g1.left >= s.benchL && g1.right < s.windowL, 'hung above the bench, clear of the window');
const hemAboveRail = (s.backTop - g1.bottom) / PX_PER_M;
assert.ok(hemAboveRail > .03 && hemAboveRail < .1, `its hem hangs just above the back rail (${hemAboveRail.toFixed(3)} m)`);
assert.ok(hanging(hung, gown) && !hanging({ x: hung.x + 2, y: hung.y }, gown));
// A resized gown keeps its grip; its hem goes where its length takes it.
const larger = { snapshot: resizeSnapshot(gown.snapshot, 28 / 24)! };
const rehung = hangIfNear(hung, larger)!, g2 = extent(larger, rehung);
assert.ok(rehung, 'a resized gown at the clip is hung again');
assert.ok(Math.abs(rehung.x + upperEdge(larger).x * UNIT - grip.x) < 1e-9 && Math.abs(rehung.y - upperEdge(larger).y * UNIT - grip.y) < 1e-9, 'the same grip after resizing');
assert.ok(g2.bottom > s.backTop && g2.bottom < s.seatTop, 'a 28 cm gown hangs behind the bench back, above the seat');
assert.equal(hangIfNear({ x: hung.x + CLIP.snap + 40, y: hung.y }, gown), undefined, 'released far from the clip, it is not hung');
// A large change carries the strap beyond the clip's drag reach: keeping the grip
// then depends on remembering the attachment, not on proximity.
const small = { snapshot: resizeSnapshot(gown.snapshot, 8 / 24)! }, e0 = upperEdge(gown), e1 = upperEdge(small);
const travel = Math.hypot((e1.x - e0.x) * UNIT, (e1.y - e0.y) * UNIT);
assert.ok(travel > CLIP.snap, `an 8 cm gown's strap moves ${travel.toFixed(0)} px, beyond the ${CLIP.snap} px reach`);
assert.equal(hangIfNear(hung, small), undefined, 'so proximity alone would drop it');
// Hung gown and resting coat overlap: the coat is in front; the gown's upper half shows above it.
const shown = (c1.top - g1.top) / PX_PER_M;
assert.ok(shown > .6, `the gown shows ${shown.toFixed(2)} m above the coat`);
// Snapping: released over the bench, a garment rests on the seat; elsewhere it stays.
const near = rest(nook, { x: 300, y: 650 }, coat);
assert.ok(Math.abs(near.y - captureBounds(coat).minY * UNIT - s.seatFront) < 1e-9, 'a coat dropped over the bench rests on the seat');
const away = { x: 900, y: 300 }; assert.equal(rest(nook, away, coat), away);

// Walking: clear of the bench end, and partly behind the 0.10 m wall return.
const sil = { minX: -.895, maxX: .895, minY: -1.675, maxY: 1.86 };
const [lo, hi] = walkLimits(nook, sil);
assert.ok(Math.abs(lo + sil.minX * UNIT - s.benchR - BENCH_CLEAR_M * PX_PER_M) < 1e-9);
assert.ok(Math.abs(hi + sil.maxX * UNIT - s.returnL - RETURN_REACH_M * PX_PER_M) < 1e-9 && RETURN_REACH_M < m(8.3333) + 1e-3, 'never past the return');
assert.deepEqual(walkTo(nook, sil, { x: -999, depth: .7 }), { x: lo, depth: 0 });
assert.deepEqual(walkTo(nook, sil, { x: 9999, depth: 0 }), { x: hi, depth: 0 });
console.log(`Recital room geometry passed: ${PX_PER_M.toFixed(1)} px/m, bench ${m(nook.benchR - nook.benchL).toFixed(2)} m, gown clipped at ${CLIP.gripM} m with its hem ${hemAboveRail.toFixed(2)} m above the rail (28 cm: ${((g2.bottom - s.backTop) / PX_PER_M).toFixed(2)} m behind it).`);
