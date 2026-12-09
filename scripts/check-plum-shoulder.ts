import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCrossWrapTop } from '../src/fold/outfitCollection';
import { completePattern, DEFAULT_OPTIONS, garmentDecisions, optionsFromParams, refoldPattern, sharedFoldPrefix, validFoldChoices } from '../src/fold/garmentOptions';
import { buildGarment } from '../src/fold/garments';
import { checkState, modelPoly, isFlipped } from '../src/fold/engine';
import { signedArea, type Vec2 } from '../src/fold/geometry';
import { buildTimeline, evaluateFrame, posePoint, LAYER_GAP } from '../src/fold/timeline';
import { resizeSnapshot } from '../src/board/snapshot';
import type { BoardItem, FrozenPiece } from '../src/board/model';
import { interiorPiercing } from './experiment-collision';
import { DEEPER_TOP, SHIPPED_CREASE, SHOULDER_INSET, shoulderCrease, shoulderOf, withShoulder } from '../studies/plum-shoulder/shoulders';

// The Plum shoulder fit study tests one construction change to the Cross-wrap
// top: its two shoulder creases moved inwards. The shared design is unchanged;
// the study carries a top folded from the proposed construction. This proves
// that capture is exactly the engine's fold of that construction, that the
// construction keeps the checks every outfit fold meets, and that only the
// shoulder corners change.
// The classic top is the frozen historical one: rebuilding the scene with
// deeper shoulders must not change what this study calls classic.
const board = JSON.parse(readFileSync(new URL('../studies/plum-stage/historical-garments.json', import.meta.url), 'utf8')) as { items: BoardItem[] };
const shipped = board.items[0];
assert.equal(shipped.title, 'Cross-wrap top · Oat linen'); assert.deepEqual(shipped.foldRecipe, { design: 'wrap-top' });
// The scene now ships the deeper top, recorded as such.
const scene = JSON.parse(readFileSync(new URL('../src/scenes/the-first-plum-blossom.board.json', import.meta.url), 'utf8')) as { items: BoardItem[] };
assert.deepEqual(scene.items[0].snapshot, DEEPER_TOP, 'the scene wears the deeper top'); assert.deepEqual(scene.items[0].foldRecipe, { design: 'wrap-top', shoulder: 'deeper' });
assert.deepEqual({ ...scene.items[0], snapshot: null, foldRecipe: null }, { ...shipped, snapshot: null, foldRecipe: null }, 'in the same place');
assert.deepEqual(scene.items.slice(1).map(i => i.snapshot), board.items.slice(1).map(i => i.snapshot), 'skirt and capelet are the same folds');

// The construction now lives in the shared design, chosen by the fold recipe's
// `shoulder`. The classic crease is the one every saved top was folded with.
function construction(inset: number) {
  const c = buildCrossWrapTop(inset ? 'deeper' : 'classic'), crease = shoulderCrease(inset);
  const ops = c.ops.filter(op => op.kind === 'fold' && op.id.startsWith('wrap-shoulder-'));
  assert.equal(ops.length, 2, 'two shoulder folds');
  for (const op of ops) if (op.kind === 'fold') {
    const s = op.id.endsWith('left') ? -1 : 1, f = op.folds[0];
    assert.deepEqual([f.a.x, f.a.y, f.b.x, f.b.y], [s * crease.a[0], crease.a[1], s * crease.b[0], crease.b[1]]);
  }
  return c;
}
assert.deepEqual([SHIPPED_CREASE.a, SHIPPED_CREASE.b], [[.60, .68], [.43, 1]], 'the classic crease is unchanged');
const vertices = (piece: FrozenPiece) => { const out: [number, number][] = [], p = piece.geometries[0].position; for (let i = 0; i < p.length; i += 3) out.push([p[i], p[i + 1]]); return out; };
/** The same points, each within 1e-6: the capture was folded with the crease written to nine decimals. */
const samePoints = (a: [number, number][], b: [number, number][]) => a.every(([x, y]) => b.some(([u, v]) => Math.hypot(x - u, y - v) < 1e-6)) && b.every(([x, y]) => a.some(([u, v]) => Math.hypot(x - u, y - v) < 1e-6));
const inside = (poly: Vec2[], p: Vec2) => poly.every((a, i) => { const b = poly[(i + 1) % poly.length]; return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= -1e-10; });
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));

for (const [inset, piece, label] of [[0, shipped.snapshot, 'shipped'], [SHOULDER_INSET, DEEPER_TOP, 'deeper']] as const) {
  const c = construction(inset), tl = buildTimeline(c.ops), last = tl.states.at(-1)!;
  for (const [i, s] of tl.states.entries()) assert.deepEqual(checkState(s, `${label}:${i}`), []);
  // Rigid facets, closed hinges, nothing below the table and no piercing, as check-outfit-folds asks of every outfit.
  let gap = 0, lowest = Infinity, piercings = 0;
  for (const op of tl.ops) for (let i = 0; i <= 40; i++) {
    const M = evaluateFrame(op, i / 40);
    for (const p of op.pieces) for (let j = 0; j < p.poly.length; j++) {
      const a = p.poly[j], b = p.poly[(j + 1) % p.poly.length];
      assert(Math.abs(distance(posePoint(M, p.index * 12, a.x, a.y), posePoint(M, p.index * 12, b.x, b.y)) - Math.hypot(a.x - b.x, a.y - b.y)) < 1e-9, `${label}: facet stretches`);
    }
    for (const h of op.hinges) for (const m of [h.m0, h.m1]) gap = Math.max(gap, distance(posePoint(M, h.a * 12, m.x, m.y), posePoint(M, h.b * 12, m.x, m.y)));
    for (const p of op.pieces) for (const m of p.poly) lowest = Math.min(lowest, posePoint(M, p.index * 12, m.x, m.y)[2]);
    const triangles = op.pieces.flatMap(p => p.poly.slice(1, -1).map((_, j) => ({ id: p.id, points: [p.poly[0], p.poly[j + 1], p.poly[j + 2]].map(m => posePoint(M, p.index * 12, m.x, m.y)) })));
    for (let a = 0; a < triangles.length; a++) for (let b = a + 1; b < triangles.length; b++) if (triangles[a].id !== triangles[b].id && interiorPiercing(triangles[a].points, triangles[b].points)) piercings++;
  }
  assert(gap <= 8 * LAYER_GAP && lowest >= -1e-9 && piercings === 0, `${label}: hinge ${gap}, floor ${lowest}, piercings ${piercings}`);
  let covered = 0, reverse = 0;
  for (let y = -1; y < 1; y += .01) for (let x = -1; x < 1; x += .01) {
    const hit = last.facets.filter(f => { const p = modelPoly(f); return inside(signedArea(p) < 0 ? p.reverse() : p, { x: x + .005, y: y + .005 }); }).sort((a, b) => b.rank - a.rank)[0];
    if (hit) { covered++; if (isFlipped(hit)) reverse++; }
  }
  assert(reverse / covered > .09 && reverse / covered < .40, `${label}: lining or printed face buried`);
  // The capture is exactly this fold: its sheet vertices are the final facets' vertices.
  const engine: [number, number][] = []; for (const f of last.facets) for (const p of modelPoly(f)) engine.push([p.x, p.y]);
  assert(samePoints(vertices(piece), engine), `${label}: the capture is the engine's fold of the ${label} construction`);
  assert(!samePoints(vertices(piece), vertices(label === 'shipped' ? DEEPER_TOP : shipped.snapshot)), `${label}: and not the other one`);
  console.log(`${label} shoulder: ${new Set(engine.map(p => p.map(v => v.toFixed(5)).join())).size} sheet vertices match the capture; rigid, hinge ${gap.toFixed(4)}, floor ${lowest.toFixed(4)}, piercings 0, reverse ${(reverse / covered * 100).toFixed(1)}%`);
}

// Same paper, print, parts and placement frame; only shoulder-corner vertices move.
assert.deepEqual(DEEPER_TOP.materials, shipped.snapshot.materials, 'same Oat linen and print');
assert.deepEqual(DEEPER_TOP.parts, shipped.snapshot.parts, 'same parts and capture matrices');
const a = shipped.snapshot.geometries[0].position, b = DEEPER_TOP.geometries[0].position; let moved = 0, far = 0;
for (let i = 0; i < a.length; i += 3) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) {
  moved++; assert(Math.abs(a[i]) > .3 && a[i + 1] > .7, `only shoulder corners move (${a[i]}, ${a[i + 1]})`);
  far = Math.max(far, Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1]));
}
// The visible crease moves by the inset; the folded-back corner behind it, reflected in that crease, moves up to twice as far.
assert(moved > 0 && far < 2.5 * SHOULDER_INSET, `corner vertices move ${far}`);
const crease = shoulderCrease(SHOULDER_INSET);
assert.ok(Math.abs(crease.b[0] - .4125) < 1e-12 && crease.a[0] === .6, 'the crease still runs from the side to the top edge');

// The study exchanges only the folded geometry, whatever the top's size or print.
assert.equal(shoulderOf(shipped, shipped.snapshot), 0);
const deeper = withShoulder(shipped, 1, shipped.snapshot)!;
assert.equal(shoulderOf(deeper, shipped.snapshot), 1);
assert.deepEqual({ ...deeper, snapshot: undefined, foldRecipe: undefined }, { ...shipped, snapshot: undefined, foldRecipe: undefined }, 'same place, size and title');
assert.deepEqual(deeper.foldRecipe, { design: 'wrap-top', shoulder: 'deeper' }, 'the recipe records the deeper shoulders');
assert.deepEqual(withShoulder(deeper, 0, shipped.snapshot), shipped, 'and back exactly');
const larger = { ...shipped, snapshot: resizeSnapshot(shipped.snapshot, 20 / 18)!, paperSize: { sideCm: 20 } };
const largerDeeper = withShoulder(larger, 1, shipped.snapshot)!;
assert.equal(shoulderOf(largerDeeper, shipped.snapshot), 1); assert.deepEqual(largerDeeper.snapshot.parts, larger.snapshot.parts, 'a resized top keeps its size');
const other = { ...shipped, snapshot: board.items[2].snapshot };
assert.equal(shoulderOf(other, shipped.snapshot), -1); assert.equal(withShoulder(other, 1, shipped.snapshot), undefined, 'another fold is left alone');
// The fold recipe: a top saved before the choice has no `shoulder` and keeps
// classic shoulders through Refold, whatever the default; new captures record it.
const legacy = { design: 'wrap-top' } as const;
assert(validFoldChoices('wrap-top', legacy), 'a saved top without a shoulder choice stays valid');
assert(validFoldChoices('wrap-top', { design: 'wrap-top', shoulder: 'deeper' }) && validFoldChoices('wrap-top', { design: 'wrap-top', shoulder: 'classic' }));
assert(!validFoldChoices('wrap-top', { design: 'wrap-top', shoulder: 'square' }) && !validFoldChoices('wrap-top', { design: 'wrap-top', sleeves: 'classic' }), 'nothing else is accepted');
assert.deepEqual(completePattern(legacy), { design: 'wrap-top', shoulder: 'classic' }, 'Refold spells out the classic shoulders');
for (const defaults of [DEFAULT_OPTIONS, { ...DEFAULT_OPTIONS, wrapShoulder: 'deeper' as const }]) {
  // The Refold address carries the choice, so the default never decides an old top.
  const options = { ...defaults, ...optionsFromParams(new URLSearchParams(completePattern(legacy))) };
  assert.equal(options.wrapShoulder, 'classic');
  assert.deepEqual(buildGarment('wrap-top', options).ops, construction(0).ops, 'an old top refolds unchanged');
}
assert.deepEqual(refoldPattern('wrap-top', { ...DEFAULT_OPTIONS, wrapShoulder: 'deeper' }), { design: 'wrap-top', shoulder: 'deeper' });
assert.equal(DEFAULT_OPTIONS.wrapShoulder, 'deeper', 'new tops fold deeper shoulders');
assert.deepEqual(refoldPattern('wrap-top', DEFAULT_OPTIONS), { design: 'wrap-top', shoulder: 'deeper' });
assert.deepEqual(completePattern({ design: 'wrap-top', shoulder: 'deeper' }), { design: 'wrap-top', shoulder: 'deeper' }, 'a recorded choice is kept');
const [decision] = garmentDecisions('wrap-top'), deeperOps = buildCrossWrapTop('deeper').ops, classicOps = buildCrossWrapTop('classic').ops;
assert.equal(sharedFoldPrefix(buildCrossWrapTop('classic'), buildCrossWrapTop('deeper')), classicOps.findIndex(op => op.id === decision.before), 'the folds before the shoulders are shared');
assert.equal(deeperOps.length, classicOps.length);
console.log(`Plum shoulder: crease moved ${SHOULDER_INSET} inwards (1.6 mm on 18 cm); ${moved / 3 | 0} shoulder-corner vertex entries move, nothing else.`);
console.log('These checks do not certify physical foldability or continuous collision-free motion.');
