import type { Construction } from './construction';
import type { Op } from './engine';
import { v2 } from './geometry';

type Point = [number, number];
const fold = (id: string, title: string, hint: string, a: Point, b: Point, moving: Point, sense: 'valley' | 'mountain' = 'valley', only?: string): Op => ({
  kind: 'fold', id, title, hint,
  folds: [{ name: id, a: v2(...a), b: v2(...b), moving: v2(...moving), sense, ...(only ? { only } : {}) }],
});
const turn = (id: string, title: string, hint: string): Op => ({ kind: 'turn', id, title, hint });

/** Proportions of the Short-sleeved blouse, in sheet units (the square is 2
 * wide). They were found on the rain doll at a 21 cm square, see
 * studies/rain-tops/README.md; scripts/check-blouse.ts holds them fixed. */
export const BLOUSE = {
  /** Width of each edge strip folded behind: it sets the sleeve length. */
  edge: .28,
  /** Gate folds at x = +-panel: half the body width. */
  panel: .4,
  /** Second point of the right sleeve hinge, which starts at (panel, -1). The
   * sleeve hangs 26 degrees out from vertical once the body is raised. */
  sleeve: [.135, -.576] as Point,
  /** Second point of the right neckline hinge, which starts at (panel, 1). */
  neck: [.08, .84] as Point,
  /** Height of the body fold. */
  body: -.06,
} as const;

/** One intact square folded as a short-sleeved top sized to a paper doll's
 * arms. It is the camp-collar shirt's sequence with other proportions: wide
 * edge strips folded behind instead of narrow cuffs turned forward, a narrower
 * body, steeper sleeve hinges and a body raised from higher, so each sleeve is
 * a short panel corner that starts at the shoulder and hangs along the upper
 * arm. An arm leaves through the sleeve's lower edge, above the elbow.
 *
 * Order matters as on the camp shirt: the sleeve hinges start at the gate
 * folds' free lower ends (an interior hinge would tear), and the neckline is
 * turned out before the body is raised. The shoulders stay square: sloping
 * them through the wide strips folds more layers than the hinge check allows.
 *
 * A flat garment silhouette with continuous backing at the neck: no neck
 * opening, armholes or lock. Rigid facets and sampled motion are checked
 * separately; they do not establish that paper folds this way.
 */
export function buildBlouse(): Construction {
  const e = 1 - BLOUSE.edge, p = BLOUSE.panel, [sx, sy] = BLOUSE.sleeve, [nx, ny] = BLOUSE.neck, corner = (3 * p - e) / 2;
  return {
    name: 'Short-sleeved blouse',
    meta: { top: 1, shoulderPoint: v2(-p, 1), sleeveCutDir: v2(1, 0) },
    ops: [
      fold('blouse-edge-left', 'Fold the first wide edge behind',
        'Fold a wide strip of the left edge away from you, behind the print: a little over a quarter of the way to the centre. It sets the sleeve length and stays out of sight.',
        [-e, -1.5], [-e, 1.5], [-1, 0], 'mountain'),
      fold('blouse-edge-right', 'Fold the matching edge behind',
        'Fold the opposite strip behind to match. Crease both firmly: the sleeves will open through them.',
        [e, -1.5], [e, 1.5], [1, 0], 'mountain'),
      turn('blouse-reverse', 'Turn the paper over',
        'The two strips now lie on top. The print will return on the panels.'),
      fold('blouse-panel-left', 'Bring in the first panel',
        'Fold the left side toward the centre, leaving a narrow gap between the panels.',
        [-p, -1.5], [-p, 1.5], [-1, 0]),
      fold('blouse-panel-right', 'Bring in the matching panel',
        'Fold the right side in. The two free lower corners become the sleeves.',
        [p, -1.5], [p, 1.5], [1, 0]),
      fold('blouse-sleeve-left', 'Open the first sleeve corner',
        'Lift only the lower corner of the left panel and swing it outward, pivoting at the foot of its side fold. The backing stays flat.',
        [-p, -1], [-sx, sy], [-corner, -1], 'valley', 'blouse-panel-left'),
      fold('blouse-sleeve-right', 'Open the other sleeve corner',
        'Open the matching corner. The folded-back strips make each sleeve short, with a clean folded lower edge.',
        [p, -1], [sx, sy], [corner, -1], 'valley', 'blouse-panel-right'),
      fold('blouse-neck-left', 'Turn out the first neckline corner',
        'Lift only the upper inner corner of the left panel and fold it outward. Its reverse begins a plain band at the neck.',
        [-p, 1], [-nx, ny], [-nx, 1], 'valley', 'blouse-panel-left'),
      fold('blouse-neck-right', 'Turn out the matching corner',
        'Fold the other inner corner outward. The band between them is the continuous backing sheet; there is no neck opening.',
        [p, 1], [nx, ny], [nx, 1], 'valley', 'blouse-panel-right'),
      fold('blouse-body', 'Raise the body to the neckline',
        'Lift the lower part as one stack, sleeves and all, and fold it up over the front. This is the thick fold. Its edge stops just below the top; nothing is tucked or locked.',
        [-1.5, BLOUSE.body], [1.5, BLOUSE.body], [0, -1]),
    ],
  };
}
