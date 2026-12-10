// The rain tops study's fold checks: every state through checkState, and each
// operation sampled at 160 frames for rigid edges, hinge gaps, the table and
// triangle piercing, as scripts/check-camp-shirt.ts does for the shipped shirt.
// Run: node --import tsx studies/rain-tops/check.ts
// Digital checks only: they do not establish that paper folds this way.
import { buildTimeline, evaluateFrame, posePoint, LAYER_GAP } from '../../src/fold/timeline';
import { checkState, modelPoly, isFlipped } from '../../src/fold/engine';
import type { Construction } from '../../src/fold/construction';
import { buildCampShirt } from '../../src/fold/campShirt';
import { buildLapelVest } from '../../src/fold/lapelVest';
import { interiorPiercing } from '../../scripts/experiment-collision';
import { buildBlouse, CAMP_PROPORTIONS, RAIN_BLOUSE } from './blouse';

const distance = (a: number[], b: number[]) => Math.hypot(...a.map((x, i) => x - b[i]));
const key = (c: Construction) => buildTimeline(c.ops).states.at(-1)!.facets
  .map(f => `${isFlipped(f)}:${modelPoly(f).map(p => `${p.x.toFixed(9)},${p.y.toFixed(9)}`).join(' ')}`).sort().join('\n');

export function checkConstruction(c: Construction, frames = 160) {
  const tl = buildTimeline(c.ops);
  const problems = tl.states.flatMap((s, i) => checkState(s, String(i)));
  let maxGap = 0, maxEdge = 0, minZ = Infinity, piercings = 0;
  for (const op of tl.ops) for (let k = 0; k <= frames; k++) {
    const M = evaluateFrame(op, k / frames);
    for (const p of op.pieces) for (let i = 0; i < p.poly.length; i++) {
      const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length];
      const A = posePoint(M, p.index * 12, a.x, a.y), B = posePoint(M, p.index * 12, b.x, b.y);
      minZ = Math.min(minZ, A[2]); maxEdge = Math.max(maxEdge, Math.abs(distance(A, B) - Math.hypot(a.x - b.x, a.y - b.y)));
    }
    for (const h of op.hinges) for (const m of [h.m0, h.m1]) maxGap = Math.max(maxGap, distance(posePoint(M, h.a * 12, m.x, m.y), posePoint(M, h.b * 12, m.x, m.y)));
    const tris = op.pieces.flatMap(p => p.poly.slice(1, -1).map((_, j) => ({ id: p.id, pts: [p.poly[0], p.poly[j + 1], p.poly[j + 2]].map(m => posePoint(M, p.index * 12, m.x, m.y)) })));
    for (let a = 0; a < tris.length; a++) for (let b = a + 1; b < tris.length; b++) if (tris[a].id !== tris[b].id && interiorPiercing(tris[a].pts, tris[b].pts)) piercings++;
  }
  const last = tl.states.at(-1)!;
  // Smallest facet: a physical-paper warning sign, not a pass/fail.
  const area = (poly: { x: number; y: number }[]) => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;
  return { name: c.name, steps: c.ops.length, facets: last.facets.length, problems, maxGap, maxEdge, minZ, piercings,
    hingeLimit: 8 * LAYER_GAP, smallestFacet: Math.min(...last.facets.map(f => area(f.poly))),
    ok: !problems.length && !piercings && maxGap <= 8 * LAYER_GAP && maxEdge <= 1e-9 && minZ >= -1e-9 };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const same = key(buildBlouse(CAMP_PROPORTIONS)) === key(buildCampShirt());
  console.log(`Camp proportions reproduce the shipped camp shirt: ${same}`);
  for (const c of [buildBlouse(RAIN_BLOUSE), buildLapelVest('short')]) {
    const r = checkConstruction(c);
    console.log(`${r.name}: ${r.steps} steps, ${r.facets} facets, states ${r.problems.length ? r.problems[0] : 'valid'}; ` +
      `piercings ${r.piercings}, hinge gap ${r.maxGap.toFixed(4)} (limit ${r.hingeLimit.toFixed(3)}), edge drift ${r.maxEdge.toExponential(1)}, ` +
      `table ${r.minZ >= -1e-9 ? 'clear' : r.minZ}, smallest facet ${r.smallestFacet.toFixed(4)} of 4 → ${r.ok ? 'PASS' : 'FAIL'}`);
    if (!r.ok) process.exitCode = 1;
  }
}
