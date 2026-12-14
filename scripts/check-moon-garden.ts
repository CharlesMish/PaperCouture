// Run with node --import tsx scripts/check-moon-garden.ts.
// The physical comparison below is for a 150 mm square. A 6-inch sheet is 152.4 mm.
import assert from 'node:assert/strict';
import { buildChima } from '../src/fold/chima';
import { buildJeogori } from '../src/fold/jeogori';
import type { Construction } from '../src/fold/construction';
import { checkState, isFlipped, mayMove, modelPoly, specLine, type SheetState } from '../src/fold/engine';
import { centroid, lineConvexRange, signedArea, splitConvex, v2, type Vec2 } from '../src/fold/geometry';
import { buildTimeline, evaluateFrame, LAYER_GAP, posePoint, type Timeline } from '../src/fold/timeline';
import { creasePattern, vertexProblems } from './crease_pattern';
import { interiorPiercing } from './experiment-collision';
import { foldMetrics } from './foldMetrics';

const mm = 150 / 2; // material coordinates run from −1 to 1
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
const side = (a: Vec2, b: Vec2, p: Vec2) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
const contains = (poly: Vec2[], p: Vec2) => poly.every((a, i) => side(a, poly[(i + 1) % poly.length], p) >= -1e-10);
const close = (a: number, b: number, label: string) => assert(Math.abs(a - b) < 1e-8, `${label}: ${a} vs ${b}`);

// Split the finished footprint along every facet edge. Each resulting cell has
// a constant set of covering facets. This includes narrow corners a grid could
// miss and ignores zero-area touches along creases.
function footprint(state: SheetState) {
  const faces = state.facets.map(f => {
    const poly = modelPoly(f);
    return { tags: f.tags, poly: signedArea(poly) < 0 ? poly.reverse() : poly, rank: f.rank, reverse: isFlipped(f) };
  }).sort((a, b) => b.rank - a.rank);
  const pts = faces.flatMap(f => f.poly);
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const l = Math.min(...xs), r = Math.max(...xs), b = Math.min(...ys), t = Math.max(...ys);
  let cells = [[v2(l, b), v2(r, b), v2(r, t), v2(l, t)]];
  for (const { poly } of faces) for (const [i, a] of poly.entries()) {
    const end = poly[(i + 1) % poly.length];
    cells = cells.flatMap(cell => {
      const { pos, neg } = splitConvex(cell, p => side(a, end, p));
      return [...(pos ? [pos] : []), ...(neg ? [neg] : [])];
    });
  }
  let print = 0, reverse = 0, layers = 0, material = 0;
  for (const cell of cells) {
    const p = centroid(cell), stack = faces.filter(f => contains(f.poly, p));
    if (!stack.length) continue;
    const area = signedArea(cell);
    if (stack[0].reverse) reverse += area;
    else print += area;
    layers = Math.max(layers, stack.length);
    material += area * stack.length;
  }
  close(material, 4, 'area counted through all layers of the uncut square');
  assert(print > 0 && reverse > 0, 'both colours of paper are visible');
  const at = (x: number, y: number) => faces.find(f => contains(f.poly, v2(x, y)));
  return { print, reverse, layers, at, width: (r - l) * mm, height: (t - b) * mm, pts };
}

// How many layers actually bend along a common segment of the same crease?
// Each step here has one hinge line. Use the pre-fold stack and exclude
// stationary paper behind a returned flap, as well as endpoint contacts.
function bendingLayers(tl: Timeline) {
  return tl.ops.map(({ op, index }) => {
    assert(op.kind === 'fold' && op.folds.length === 1);
    const spec = op.folds[0], line = specLine(spec);
    const spans = tl.states[index].facets.filter(f => mayMove(spec, f))
      .map(f => lineConvexRange(line.p, line.dir, modelPoly(f)))
      .filter((s): s is [number, number] => !!s);
    const ends = spans.flat().sort((a, b) => a - b);
    let peak = 0;
    for (let i = 1; i < ends.length; i++) {
      if (ends[i] - ends[i - 1] < 1e-9) continue;
      const x = (ends[i] + ends[i - 1]) / 2;
      peak = Math.max(peak, spans.filter(([a, b]) => a < x && b > x).length);
    }
    return peak;
  });
}

function checkMotion(tl: Timeline) {
  let gap = 0, drift = 0, floor = Infinity;
  for (const op of tl.ops) {
    if (op.index) {
      const prev = tl.ops[op.index - 1], last = evaluateFrame(prev, 1), first = evaluateFrame(op, 0);
      for (const piece of op.pieces) {
        const parent = prev.pieces.find(f => contains(f.poly, centroid(piece.poly)));
        assert(parent, `${op.op.id}: no parent facet`);
        for (const p of piece.poly) {
          const a = posePoint(last, parent.index * 12, p.x, p.y), b = posePoint(first, piece.index * 12, p.x, p.y);
          assert(distance(a, b) < 1e-9, `${op.op.id}: paper jumped between steps`);
        }
      }
    }
    for (let k = 0; k <= 160; k++) {
      const frame = evaluateFrame(op, k / 160);
      const point = (i: number, p: Vec2) => posePoint(frame, i * 12, p.x, p.y);
      for (const h of op.hinges) for (const p of [h.m0, h.m1]) {
        gap = Math.max(gap, distance(point(h.a, p), point(h.b, p)));
      }
      const triangles = op.pieces.flatMap(({ index, poly }) => {
        const points = poly.map(p => point(index, p));
        for (const [i, p] of poly.entries()) {
          const j = (i + 1) % poly.length;
          const rest = Math.hypot(p.x - poly[j].x, p.y - poly[j].y);
          drift = Math.max(drift, Math.abs(distance(points[i], points[j]) - rest));
          floor = Math.min(floor, points[i][2]);
        }
        return points.slice(1, -1).map((p, i) => ({ index, tri: [points[0], p, points[i + 2]] }));
      });
      for (let i = 0; i < triangles.length; i++) for (let j = i + 1; j < triangles.length; j++) {
        const a = triangles[i], b = triangles[j];
        if (a.index !== b.index && interiorPiercing(a.tri, b.tri)) {
          assert.fail(`${op.op.id}: piercing at ${k}/160, facets ${a.index} and ${b.index}`);
        }
      }
    }
    assert(gap <= 8 * LAYER_GAP + 1e-9, `${op.op.id}: hinge gap ${gap}`);
    assert(drift < 1e-9 && floor >= -1e-9, `${op.op.id}: edge drift ${drift}, floor ${floor}`);
  }
  return { gap, drift, floor };
}

function check(c: Construction) {
  const tl = buildTimeline(c.ops);
  assert.equal(new Set(c.ops.map(o => o.id)).size, c.ops.length);
  for (const [i, state] of tl.states.entries()) assert.deepEqual(checkState(state, `${c.name} ${i}`), []);
  assert.deepEqual(vertexProblems(creasePattern(c)), []);
  const { gap, drift, floor } = checkMotion(tl);
  const f = footprint(tl.states.at(-1)!);
  const m = foldMetrics(c, 15);
  const bending = bendingLayers(tl);
  const percent = f.print * 100 / (f.print + f.reverse);
  console.log(`${c.name} on 15 cm paper • ${f.width.toFixed(2)} × ${f.height.toFixed(2)} mm, ` +
    `${percent.toFixed(2)}% print, ${(100 - percent).toFixed(2)}% reverse, max ${f.layers} layers, ${Math.max(...bending)} at a crease, ` +
    `narrowest facet ${m.narrowestFacetMm} mm. ${tl.ops.length} steps × 161 poses, 0 piercings, ` +
    `hinge gap ${gap.toFixed(4)}, drift ${drift.toExponential(2)}, floor ${floor.toFixed(4)}.`);
  return { ...f, bending };
}

const skirt = check(buildChima());
const edge = (y: number) => {
  const xs = skirt.pts.filter(p => Math.abs(p.y - y) < 1e-9).map(p => p.x);
  return (Math.max(...xs) - Math.min(...xs)) * mm;
};
// One sixteenth turns down. Each side starts 5/16 of the square in and
// widens by 1/16 of that inset by the time it meets the band crease.
close(edge(-1), 150, 'full hem (mm)');
close(skirt.height, 150 * 15 / 16, 'height (mm)');
close(edge(7 / 8), 150 * (1 - 2 * 5 / 16 * 15 / 16), 'band width (mm)');
close(skirt.reverse, .125 * (.828125 + .75) / 2, 'reverse trapezoid at the waist');
assert.equal(skirt.layers, 6);
assert.equal(skirt.at(0, .84)?.reverse, true);
for (const sign of [-1, 1]) {
  assert(skirt.at(sign * .6, 0)?.tags.some(t => t.endsWith('-return')), 'a returned side pleat');
}
assert.equal(skirt.at(0, -.9)?.tags.length, 0, 'unbroken print at the hem');
assert.deepEqual(skirt.bending, [1, 1, 1, 1, 3]);
console.log(`Chima dimensions • ${edge(-1)} mm hem, ${skirt.height.toFixed(3)} mm high, ${edge(7 / 8).toFixed(3)} mm wide at the top.`);

const jacket = check(buildJeogori());
assert.deepEqual(jacket.bending, [1, 1, 3, 3]);
close(jacket.width, 120, 'jacket width (mm)');
for (const sign of [-1, 1]) {
  const lapel = jacket.at(sign * .19, .72);
  assert(lapel?.reverse && lapel.tags.includes('jeogori-band'), 'both lapels come from the returned strip');
  assert.equal(jacket.at(sign * .68, -.05)?.reverse, false, 'printed sleeve extends below the body');
}
assert(jacket.at(0, .49)?.tags.includes('jeogori-right'), 'the second lapel crosses the first');
assert.equal(jacket.layers, 8);
assert(jacket.reverse / (jacket.print + jacket.reverse) > .09, 'visible contrasting lapels');
assert(jacket.print / (jacket.print + jacket.reverse) > .85, 'print remains the main field');
console.log('Sampling excludes tangencies and unsampled instants. Layer counts describe overlapping paper, not physical thickness or springback.');
