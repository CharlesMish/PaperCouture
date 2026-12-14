import type { Construction } from './construction';
import { v2 } from './geometry';

/** A chima-inspired paper skirt. The two gathers are triangles, each pivoting
 * at the lower corner. Bisecting the folded flap brings its long free edge
 * exactly onto the side crease. Both print faces return to view. The entire
 * bottom edge is left intact for a border or a large repeating print.
 *
 * On a 6-inch square, mark 1⅞ inches from each end of the top and turn down
 * ⅜ inch for the band. On any square the marks are 5/16 of the side from
 * each end. One easy gauge is to halve the distance between ¼ and ⅜.
 * The short band crosses three layers at the sides, one at the middle.
 * This is a flat paper-doll interpretation of a gathered skirt.
 */
export function buildChima(): Construction {
  const ops: Construction['ops'] = [];
  const top = 1 - 2 / 16;
  const inset = 2 * 5 / 16;
  const halfWaist = 1 - inset;
  const slant = Math.atan(inset / 2);
  // Measured from vertical at the hem, the crease is at one slant and
  // the reflected edge at two. Their bisector makes the return crease.
  const returnX = 1 - 2 * Math.tan(1.5 * slant);

  // Work one side at a time. With both corners turned in at once the
  // loose tips would overlap at the centre.
  for (const sign of [-1, 1]) {
    const side = sign < 0 ? 'left' : 'right';
    const gather = 'chima-' + side;
    const corner = v2(sign, -1);
    ops.push({
      kind: 'fold', id: gather, title: `Gather the ${side} side`,
      hint: sign < 0
        ? 'Print up. Mark the top edge 5/16 of the way from each end. Fold the upper left corner in along a line from the lower left corner to the left mark.'
        : 'Repeat on the right. Crease from the lower right corner to the right mark and bring the upper corner in.',
      folds: [{ name: gather, a: v2(sign * halfWaist, 1), b: corner, moving: v2(sign, 1), sense: 'valley' }],
    });
    const turn = gather + '-return';
    ops.push({
      kind: 'fold', id: turn, title: `Open the ${side} pleat`,
      hint: `Lift just the loose triangle. Keep the bottom point still and bring its long free edge out to meet the sloping ${side} crease. The print shows again.`,
      folds: [{ name: turn, a: v2(sign * returnX, 1), b: corner, moving: v2(-sign, 0), sense: 'valley', only: gather }],
    });
  }

  ops.push({
    kind: 'fold', id: 'chima-band', title: 'Turn down the high band',
    hint: 'Fold the top strip down over the pleats, one sixteenth of the original square deep. Match the ends and press from the middle out.',
    folds: [{ name: 'chima-band', a: v2(-1, top), b: v2(1, top), moving: v2(0, 1), sense: 'valley' }],
  });
  return {
    name: 'Chima skirt',
    meta: { top, shoulderPoint: v2(-(halfWaist + (1 - top) * Math.tan(slant)), top), sleeveCutDir: v2(1, 0) },
    ops,
  };
}
