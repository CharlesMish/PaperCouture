import type { Construction } from '../../../src/fold/construction';
import { v2 } from '../../../src/fold/geometry';
import { buildNecktie } from '../../../src/fold/necktie';

// The printed square starts face up. v points to the knot corner when the
// finished necktie is displayed upright. u runs across the blade.
const point = (u: number, v: number) => v2((v-u)/Math.SQRT2, (u+v)/Math.SQRT2);

export function buildContrastTie(): Construction {
  const original = buildNecktie();
  const crease = .8, slope = .32;
  return {
    ...original,
    name: 'Diagonal contrast fold',
    ops: [
      {
        kind: 'fold', id: 'tie-contrast-cap', title: 'Turn down the corner on the bias',
        hint: 'Bring the knot corner forward over the print. The reverse face becomes the colour at the neck.',
        folds: [{
          name: 'tie-contrast-cap', a: point(-1, crease-slope), b: point(1, crease+slope),
          moving: point(0, Math.SQRT2), sense: 'valley',
        }],
      },
      // Reverse the square, narrow both sides twice and reveal the printed blade.
      ...original.ops.slice(0, original.ops.findIndex(op => op.id === 'tie-knot')),
    ],
  };
}
