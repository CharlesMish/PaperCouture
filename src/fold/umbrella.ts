import type { Construction } from './construction';
import type { Op } from './engine';
import { v2 } from './geometry';
import { buildSensu, radialPleatSpec, sensuGeometry } from './sensu';

export type UmbrellaState = 'open' | 'closed';

/** The canopy retains one square. A half-octagon is pleated along radii,
 * with wider radial tucks for its closed arrangement. */
export function buildUmbrellaCanopy(state: UmbrellaState = 'open'): Construction {
  const fan = buildSensu({ pleats: 4, halfSpread: 82, side: 'print' });
  const g = sensuGeometry({ pleats: 4, halfSpread: 82, side: 'print' });
  if (state === 'closed') {
    g.half = 8 * Math.PI / 180;
    g.tuck = (Math.PI / 2 - g.half) / (2 * g.n);
    g.panel = g.half / (g.n + .5);
    g.inner = Array.from({length:g.n}, (_, k) => Math.PI / 2 - g.panel / 2 - g.tuck - k * (g.panel + 2 * g.tuck));
  }
  const ops: Op[] = fan.ops.map((op,index) => ({ ...op,
    id: op.id.replace('sensu', 'umbrella'),
    title: op.title,
    hint: index < 2 ? op.hint.replaceAll('rivet', 'centre of the lower edge').replaceAll('fan', 'canopy')
      : `Pleat both sides from the outer edge toward the middle. The paired folds bring the canopy to ${state === 'open' ? 'a broad arch' : 'a narrow folded bundle'}.`,
    ...(op.kind === 'collapse' ? { collapse: radialPleatSpec(g, g.n - 1 - (index - 2)) } : {}),
  }));
  if (state === 'closed') {
    const flip = (p: {x:number;y:number}) => v2(-p.x,-p.y);
    for (let index = 0; index < ops.length; index++) {
      const op = ops[index];
      if (op.kind === 'fold') ops[index] = { ...op, folds: op.folds.map(fold => ({...fold,
        a:flip(fold.a), b:flip(fold.b), moving:flip(fold.moving)})) };
      if (op.kind === 'collapse') ops[index] = {...op, collapse:{...op.collapse,
        regions:op.collapse.regions.map(region=>({...region, where:region.where.map(plane=>({...plane,
          a:flip(plane.a), b:flip(plane.b), keep:flip(plane.keep)}))})),
        creases:op.collapse.creases.map(crease=>({...crease,a:flip(crease.a),b:flip(crease.b)})),
      }};
    }
    ops[0].title = 'Fold in half, top edge behind';
    ops[0].hint = 'Fold the top edge behind to meet the bottom edge. The middle of the fold will be the closed umbrella’s pointed tip.';
    ops[1].title = 'Fold the lower corners behind';
    ops[1].hint = 'Fold both lower corners behind along the guides to round off the leaf.';
  }
  return { name: state === 'open' ? 'Umbrella canopy' : 'Umbrella canopy, closed', ops,
    meta: { top: 1, shoulderPoint: v2(0, 1), sleeveCutDir: v2(1, 0) } };
}

/** A second square forms the stick and two angular bends at its grip. */
export function buildUmbrellaHandle(): Construction {
  const ops: Op[] = [{ kind: 'turn', id: 'umbrella-stick-turn', title: 'Put the print underneath',
    hint: 'Use a second square for the handle. The long outer face will show its print.' }];
  for (const [index, x] of [.5, .25, .125].entries()) ops.push({
    kind: 'fold', id: `umbrella-stick-${index}`, title: index === 0 ? 'Fold both sides to the centre' : 'Narrow the strip again',
    hint: 'Bring the two outer edges inward along the guides, keeping the strip long.',
    folds: [
      { name: `umbrella-stick-left-${index}`, a: v2(-x, -1.5), b: v2(-x, 1.5), moving: v2(-1, 0), sense: 'valley' },
      { name: `umbrella-stick-right-${index}`, a: v2(x, -1.5), b: v2(x, 1.5), moving: v2(1, 0), sense: 'valley' },
    ],
  });
  ops.push(
    { kind: 'fold', id: 'umbrella-elbow', title: 'Turn the lower end across', hint: 'Fold the lower end along the diagonal to form the first corner of the handle.',
      folds: [{ name: 'umbrella-elbow', a: v2(-.3,-.95), b: v2(.3,-.35), moving: v2(0,-1), sense: 'valley' }] },
    { kind: 'fold', id: 'umbrella-hook', title: 'Turn the tip up', hint: 'Fold the far tip up along the second diagonal. Place the top of this handle behind the middle of the canopy.',
      folds: [{ name: 'umbrella-hook', a: v2(-.6,-.31), b: v2(.2,-1.11), moving: v2(-.6,-.65), sense: 'valley' }] },
    { kind: 'turn', id: 'umbrella-stick-reveal', title: 'Turn the handle over', hint: 'The folded strip and its hooked tip are ready to place behind the canopy.' },
  );
  return { name: 'Umbrella handle', ops, meta: { top: 1, shoulderPoint: v2(0,1), sleeveCutDir: v2(1,0) } };
}
