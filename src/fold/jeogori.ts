import type { Construction } from './construction';
import type { Op } from './engine';
import { v2 } from './geometry';

/** A flat, jeogori-inspired jacket from one uncut square. The twice-turned
 * strip behind the neck comes to the front with the two sleeve folds. Its
 * reverse makes the crossing lapels. The outside lower corners travel below
 * the middle fold to form the long sleeve ends. There are no cut armholes.
 *
 * The third marks give an easy pair of landmarks at the top. At the hem
 * each mark is two strip widths in from its end. The last two folds are
 * sequential so the wearer's left front can lie over the right.
 */
export function buildJeogori(): Construction {
  const band = .1; // one twentieth of the full square
  const hem = band / 2;
  const shoulder = 1 / 3;
  const cuff = 1 - 2 * band;
  const panel = (side: -1 | 1): Op => {
    const right = side === 1;
    const id = right ? 'jeogori-right' : 'jeogori-left';
    return {
      kind: 'fold', id,
      title: right ? 'Cross the right panel' : 'Cross the left panel',
      hint: !right
        ? 'Mark the top edge in thirds. Fold the left side toward you along a line from the left third mark to two band widths in from the lower left. The sleeve tip hangs below the hem.'
        : 'Match the crease on the right, from the other third mark to two band widths in from the lower right. Let the second lapel cross over the first and press flat.',
      folds: [{
        name: id, a: v2(side * shoulder, 1), b: v2(side * cuff, hem),
        moving: v2(side, 1), sense: 'valley',
      }],
    };
  };
  return {
    name: 'Jeogori jacket',
    meta: { top: 1, shoulderPoint: v2(-shoulder, 1), sleeveCutDir: v2(shoulder - cuff, hem - 1) },
    ops: [
      {
        kind: 'fold', id: 'jeogori-band',
        title: 'Turn up the collar band',
        hint: 'Start print side up. Fold the bottom edge up by one twentieth of the square, about 8 mm on a six-inch sheet. Keep this band even.',
        folds: [{ name: 'jeogori-band', a: v2(-1, -1 + band), b: v2(1, -1 + band), moving: v2(0, -1), sense: 'valley' }],
      },
      {
        kind: 'fold', id: 'jeogori-hem',
        title: 'Fold the rectangle in half behind',
        hint: 'Take the banded edge away from you and up behind the sheet to meet the top edge. The fold nearest you becomes the jacket hem.',
        folds: [{ name: 'jeogori-hem', a: v2(-1, hem), b: v2(1, hem), moving: v2(0, -1), sense: 'mountain' }],
      },
      panel(-1), panel(1),
    ],
  };
}
