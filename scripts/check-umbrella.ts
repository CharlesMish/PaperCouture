import assert from 'node:assert/strict';
import { buildUmbrellaCanopy, buildUmbrellaHandle } from '../src/fold/umbrella';
import { buildTimeline, evaluateFrame, posePoint, LAYER_GAP } from '../src/fold/timeline';
import { checkState } from '../src/fold/engine';
import { hingeProblems } from './hingeCheck';
import { interiorPiercing } from './experiment-collision';
import { DEFAULT_OPTIONS, refoldPattern, validFoldChoices } from '../src/fold/garmentOptions';
import { buildGarment, garmentIdFrom } from '../src/fold/garments';

assert.equal(garmentIdFrom('umbrella'), 'umbrella');
for (const state of ['open','closed'] as const) {
  const opts = {...DEFAULT_OPTIONS, umbrellaState:state};
  assert.deepEqual(buildGarment('umbrella',opts),buildUmbrellaCanopy(state));
  assert(validFoldChoices('umbrella',refoldPattern('umbrella',opts)));
}
for (const [name,construction,levels] of [
  ['open canopy',buildUmbrellaCanopy('open'),8],
  ['closed canopy',buildUmbrellaCanopy('closed'),8],
  // This retained-square study is explicitly outside the eight-layer simple-fold
  // limit. Keep it out of the general chooser pending a physical paper trial.
  ['handle',buildUmbrellaHandle(),16],
] as const) {
  const timeline=buildTimeline(construction.ops);
  for (const state of timeline.states) assert.deepEqual(checkState(state,name),[],name);
  let maxGap=0;
  for (const op of timeline.ops) {
    assert.deepEqual(hingeProblems(op,21,12,levels),[],`${name}: ${op.op.id}`);
    let piercings=0;
    for (let step=0;step<=40;step++) {
      const M=evaluateFrame(op,step/40);
      for (const hinge of op.hinges) for (const point of [hinge.m0,hinge.m1]) {
        const a=posePoint(M,hinge.a*12,point.x,point.y),b=posePoint(M,hinge.b*12,point.x,point.y);
        maxGap=Math.max(maxGap,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]));
      }
      const triangles=op.pieces.flatMap(piece=>piece.poly.slice(1,-1).map((_,i)=>({id:piece.id,
        points:[piece.poly[0],piece.poly[i+1],piece.poly[i+2]].map(p=>posePoint(M,piece.index*12,p.x,p.y))})));
      for(let a=0;a<triangles.length;a++) for(let b=a+1;b<triangles.length;b++) {
        if(triangles[a].id!==triangles[b].id && interiorPiercing(triangles[a].points,triangles[b].points))piercings++;
      }
    }
    assert.equal(piercings,0,`${name}: ${op.op.id} has sampled interior piercings`);
  }
  console.log(`${name}: every state retains the square, 41 poses per fold have no interior piercing, maximum rendered hinge gap ${maxGap} (${maxGap/LAYER_GAP} levels)`);
}
