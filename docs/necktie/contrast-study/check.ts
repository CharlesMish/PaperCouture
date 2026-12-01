// Run with node --import tsx docs/necktie/contrast-study/check.ts
import assert from 'node:assert/strict';
import { checkState } from '../../../src/fold/engine';
import { buildNecktie } from '../../../src/fold/necktie';
import { buildTimeline, evaluateFrame, LAYER_GAP, posePoint } from '../../../src/fold/timeline';
import { interiorPiercing } from '../../../scripts/experiment-collision';
import { buildContrastTie } from './fold';

for (const design of [buildNecktie(), buildContrastTie()]) {
  const timeline = buildTimeline(design.ops);
  for (const [step, state] of timeline.states.entries()) {
    assert.deepEqual(checkState(state, design.name + ', step ' + step), []);
  }
  let maxGap = 0, piercings = 0, lowestZ = Infinity;
  for (const op of timeline.ops) {
    for (let sample = 0; sample <= 80; sample++) {
      const frame = evaluateFrame(op, sample / 80);
      for (const h of op.hinges) {
        for (const endpoint of [h.m0, h.m1]) {
          const a = posePoint(frame, h.a*12, endpoint.x, endpoint.y);
          const b = posePoint(frame, h.b*12, endpoint.x, endpoint.y);
          maxGap = Math.max(maxGap, Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]));
        }
      }
      const triangles = op.pieces.flatMap(piece => {
        const vertices = piece.poly.map(p => posePoint(frame, piece.index*12, p.x, p.y));
        lowestZ = Math.min(lowestZ, ...vertices.map(v => v[2]));
        return vertices.slice(1,-1).map((v,i) => ({ id: piece.id, points: [vertices[0], v, vertices[i+2]] }));
      });
      for (const [i, a] of triangles.entries()) {
        for (const b of triangles.slice(i+1)) {
          if (a.id !== b.id && interiorPiercing(a.points, b.points)) piercings++;
        }
      }
    }
  }
  assert(maxGap <= 8*LAYER_GAP + 1e-12);
  assert(lowestZ >= -1e-9);
  assert.equal(piercings, 0);
  console.log(design.name, { steps: design.ops.length, maxGap: +maxGap.toFixed(4), lowestZ, piercings });
}
