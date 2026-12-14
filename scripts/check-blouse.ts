import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildBlouse, BLOUSE } from '../src/fold/blouse';
import { buildCampShirt } from '../src/fold/campShirt';
import { GARMENTS, buildGarment, garmentIdFrom, attachmentAnchors } from '../src/fold/garments';
import { DEFAULT_OPTIONS, refoldPattern, validFoldChoices, completePattern, garmentDecisions } from '../src/fold/garmentOptions';
import { recommendedSquareCm } from '../src/fold/paperSize';
import { BROWSE_GARMENTS } from '../src/ui/designOrder';
import { applyFold, checkState, isFlipped, modelPoly, type SheetState } from '../src/fold/engine';
import { centroid, signedArea, type Vec2 } from '../src/fold/geometry';
import { buildTimeline, evaluateFrame, posePoint, LAYER_GAP } from '../src/fold/timeline';
import { FoldController } from '../src/app/controller';
import { interiorPiercing } from './experiment-collision';
import { buildBlouse as buildStudyBlouse, RAIN_BLOUSE } from '../studies/rain-tops/blouse';

// The Short-sleeved blouse as a design of its own. Thin rigid facets and
// sampled motion only: never a physical foldability proof.
const c = buildBlouse(), tl = buildTimeline(c.ops);
const inside = (poly: Vec2[], p: Vec2) => poly.every((a, i) => {
  const b = poly[(i + 1) % poly.length];
  return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) >= -1e-10;
});
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
const visibleAt = (s: SheetState, x: number, y: number) => s.facets.filter(f => {
  const poly = modelPoly(f);
  return inside(signedArea(poly) < 0 ? poly.reverse() : poly, { x, y });
}).sort((a, b) => b.rank - a.rank)[0];
const shape = (s: SheetState) => s.facets.map(f => `${isFlipped(f)}:${modelPoly(f).map(p => `${p.x.toFixed(9)},${p.y.toFixed(9)}`).join(' ')}`).sort().join('\n');

// A distinct design with its own recipe; the camp shirt is untouched by it.
assert.equal(garmentIdFrom('blouse'), 'blouse');
assert.deepEqual(buildGarment('blouse'), c);
assert.deepEqual(buildGarment('camp-shirt'), buildCampShirt());
assert.notEqual(shape(tl.states.at(-1)!), shape(buildTimeline(buildCampShirt().ops).states.at(-1)!));
assert.equal(GARMENTS.find(g => g.id === 'blouse')!.name, 'Short-sleeved blouse');
assert.equal(recommendedSquareCm('blouse'), 21);
assert.deepEqual(garmentDecisions('blouse'), [], 'No fold choices in this pass');
assert.deepEqual(refoldPattern('blouse', DEFAULT_OPTIONS), { design: 'blouse' });
assert.deepEqual(completePattern({ design: 'blouse' }), { design: 'blouse' });
assert(validFoldChoices('blouse', { design: 'blouse' }));
assert(!validFoldChoices('blouse', { design: 'blouse', shoulder: 'deeper' }), 'Another design\'s choice is not a blouse recipe');
assert.deepEqual(attachmentAnchors('blouse', 1, -.06), [], 'No reviewed accessory positions yet');
// The first paper trial is complete. The same construction is in Browse pieces and Refold.
assert(BROWSE_GARMENTS.some(g => g.id === 'blouse'));
// The study's parametric builder and this design fold the same paper.
assert.equal(shape(tl.states.at(-1)!), shape(buildTimeline(buildStudyBlouse(RAIN_BLOUSE).ops).states.at(-1)!), 'The design is the selected study construction');

assert.equal(new Set(c.ops.map(op => op.id)).size, c.ops.length);
assert.equal(c.ops.length, 10);
for (const op of c.ops) if (op.kind === 'fold') assert.equal(op.folds[0].sense, op.id.startsWith('blouse-edge-') ? 'mountain' : 'valley', op.id);
for (const [i, s] of tl.states.entries()) assert.deepEqual(checkState(s, `blouse:${i}`), []);
let maxHingeGap = 0, maxEdgeLengthError = 0, minZ = Infinity;
const perOperation = [];
for (const op of tl.ops) {
  let piercings = 0, gap = 0;
  // Discrete thin-triangle diagnostic. Excludes coplanar overlaps, tangencies,
  // sheet thickness and unsampled instants.
  for (let k = 0; k <= 160; k++) {
    const M = evaluateFrame(op, k / 160);
    for (const p of op.pieces) for (let i = 0; i < p.poly.length; i++) {
      const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length];
      const A = posePoint(M, p.index * 12, a.x, a.y), B = posePoint(M, p.index * 12, b.x, b.y);
      minZ = Math.min(minZ, A[2]);
      maxEdgeLengthError = Math.max(maxEdgeLengthError, Math.abs(distance(A, B) - Math.hypot(a.x - b.x, a.y - b.y)));
    }
    for (const h of op.hinges) for (const m of [h.m0, h.m1])
      gap = Math.max(gap, distance(posePoint(M, h.a * 12, m.x, m.y), posePoint(M, h.b * 12, m.x, m.y)));
    const triangles = op.pieces.flatMap(p => p.poly.slice(1, -1).map((_, j) => ({ id: p.id,
      points: [p.poly[0], p.poly[j + 1], p.poly[j + 2]].map(m => posePoint(M, p.index * 12, m.x, m.y)),
    })));
    for (let a = 0; a < triangles.length; a++) for (let b = a + 1; b < triangles.length; b++)
      if (triangles[a].id !== triangles[b].id && interiorPiercing(triangles[a].points, triangles[b].points)) piercings++;
  }
  assert.equal(piercings, 0, `${op.op.id}: sampled paper piercing`);
  assert(gap <= 8 * LAYER_GAP, `${op.op.id}: exceeds the existing hinge tolerance`);
  maxHingeGap = Math.max(maxHingeGap, gap);
  perOperation.push({ id: op.op.id, maxHingeGap: gap, strictTrianglePiercings: piercings });
}
assert(maxEdgeLengthError < 1e-9); assert(minZ >= -1e-9, 'The strips folded behind stay above the table in the sampled motion');
// Each operation starts where the last one ended.
for (let i = 1; i < tl.ops.length; i++) {
  const a = tl.ops[i - 1], b = tl.ops[i], A = evaluateFrame(a, 1), B = evaluateFrame(b, 0);
  for (const p of b.pieces) {
    const source = a.pieces.find(q => inside(q.poly, centroid(p.poly))); assert(source);
    for (const m of p.poly) assert(distance(posePoint(A, source.index * 12, m.x, m.y), posePoint(B, p.index * 12, m.x, m.y)) < 1e-9);
  }
}
const final = tl.states.at(-1)!;
// A sleeve cannot pivot at an interior point of its gate fold.
const sleeve = c.ops.find(op => op.id === 'blouse-sleeve-left')!;
assert(sleeve.kind === 'fold');
assert.throws(() => applyFold(tl.states[5], { ...sleeve.folds[0], a: { x: -BLOUSE.panel, y: -.8 } }), /would tear/);

// What shows from the front: a printed body and two printed sleeves, a plain
// reverse band at the neck, and none of the folded-back strips.
const points = final.facets.flatMap(modelPoly);
const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
const minY = Math.min(...points.map(p => p.y)), maxY = Math.max(...points.map(p => p.y));
const width = maxX - minX, height = maxY - minY, hem = 2 * BLOUSE.body + 1;
assert(Math.abs(minX + maxX) < 1e-9, 'Symmetric silhouette');
assert(Math.abs(maxY - 1) < 1e-9 && Math.abs(minY - BLOUSE.body) < 1e-9);
const cell = .004, area = { print: 0, reverse: 0, sleeveLeft: 0, sleeveRight: 0, reverseBelowNeck: 0 };
let neckBottom = 1;
for (let y = minY; y < maxY; y += cell) for (let x = minX; x < maxX; x += cell) {
  const f = visibleAt(final, x + cell / 2, y + cell / 2); if (!f) continue;
  if (isFlipped(f)) { area.reverse += cell ** 2; neckBottom = Math.min(neckBottom, y); if (y < .8) area.reverseBelowNeck += cell ** 2; }
  else area.print += cell ** 2;
  if (Math.abs(x + cell / 2) > BLOUSE.panel) {
    assert(!isFlipped(f), 'Outside the body only the printed sleeves show');
    assert(f.tags.includes(x < 0 ? 'blouse-sleeve-left' : 'blouse-sleeve-right'), 'Paper outside the body is that side\'s sleeve corner');
    area[x < 0 ? 'sleeveLeft' : 'sleeveRight'] += cell ** 2;
  }
}
for (const [x, y] of [[0, .3], [-.3, .5], [.3, .5], [0, hem - .05]]) assert(!isFlipped(visibleAt(final, x, y)), 'The body shows the print');
assert(isFlipped(visibleAt(final, 0, .97)), 'A reverse band at the neck');
assert.equal(area.reverseBelowNeck, 0, 'No reverse paper shows below the neckline band: no cuffs, no strips');
// Both sleeves are recognisable beside the body when the piece lies alone, and match.
assert(area.sleeveLeft > .02 && Math.abs(area.sleeveLeft - area.sleeveRight) < 1e-3, JSON.stringify(area));
// Each sleeve hangs outward and down from the shoulder: its far corner is below and outside its top.
const sleeveRight = final.facets.filter(f => f.tags.includes('blouse-sleeve-right')).flatMap(modelPoly).filter(p => p.x > BLOUSE.panel - 1e-9);
const far = sleeveRight.reduce((a, b) => b.x > a.x ? b : a), sleeveTop = Math.max(...sleeveRight.map(p => p.y));
assert(Math.abs(sleeveTop - hem) < 1e-9, 'The sleeves start at the top of the raised body, at the shoulders');
assert(far.x - BLOUSE.panel > .1 && far.y < sleeveTop - .2);
assert(Math.abs(width - 1.0804494382022471) < 1e-9, String(width)); assert(Math.abs(height - 1.06) < 1e-9, String(height));

// Uninterrupted, reversed, cancelled and repeated fold control for every operation.
for (let step = 0; step < c.ops.length; step++) {
  const ctrl: FoldController = new FoldController(c.ops.length, () => 1); ctrl.jumpTo(step);
  ctrl.next(); ctrl.update(.37); const p = ctrl.pose(); ctrl.prev(); assert.deepEqual(ctrl.pose(), p);
  ctrl.update(2); assert.equal(ctrl.step, step); ctrl.next(); ctrl.next(); assert.equal(ctrl.step, step + 1);
  ctrl.prev(); ctrl.prev(); assert.equal(ctrl.step, step);
  ctrl.beginScrub(); ctrl.scrubTo(.63); ctrl.endScrub(false); ctrl.update(2); assert.equal(ctrl.step, step);
  ctrl.beginScrub(); ctrl.scrubTo(.63); ctrl.endScrub(true); ctrl.update(2); assert.equal(ctrl.step, step + 1);
  ctrl.prev(); ctrl.update(.4); ctrl.reset(); assert.equal(ctrl.step, 0); assert(!ctrl.moving);
}
// Layers under the thick body fold, for the paper trial: facets stacked at the crease just before it is made.
const before = tl.states.at(-2)!;
const layersAt = (x: number) => before.facets.filter(f => { const poly = modelPoly(f); return inside(signedArea(poly) < 0 ? poly.reverse() : poly, { x, y: BLOUSE.body }); }).length;
const bodyFoldLayers = Math.max(...Array.from({ length: 79 }, (_, i) => layersAt(-.39 + i * .01)));
assert.equal(bodyFoldLayers, 3, "The body crease passes through the backing, a panel and its folded-back strip");
const metrics = { design: 'blouse', operations: c.ops.length, facets: final.facets.length,
  retainedMaterialArea: final.facets.reduce((n, f) => n + signedArea(f.poly), 0), width, height,
  startingSquareCm: 21, finishedCm: { width: width * 10.5, height: height * 10.5 },
  foldedBackStripCm: BLOUSE.edge * 10.5, bodyFoldLayers,
  maxHingeGap, hingeLimit: 8 * LAYER_GAP, maxEdgeLengthError, minZ,
  maxStack: Math.max(...tl.ops.flatMap(op => op.pieces.map(p => p.postZ))),
  samplesPerOperation: 161, perOperation, frontReverseFraction: area.reverse / (area.reverse + area.print), neckBandDepth: 1 - neckBottom, visibleSleeveArea: { left: area.sleeveLeft, right: area.sleeveRight },
  limits: 'Thin rigid facets only. Coplanar overlap is intentional layering; finite layer offsets separate some shared seams. No thickness, continuous collision or physical-paper certification.',
};
console.log(JSON.stringify(metrics, null, 2));
if (process.argv.includes('--dump')) {
  mkdirSync('docs/blouse/evidence', { recursive: true });
  writeFileSync('docs/blouse/evidence/geometry.json', JSON.stringify(metrics, null, 2) + '\n');
}
