import type { Construction } from '../../src/fold/construction';
import type { Op } from '../../src/fold/engine';
import { v2 } from '../../src/fold/geometry';

type Point = [number, number];
const fold = (id: string, title: string, hint: string, a: Point, b: Point, moving: Point, only?: string, sense: 'valley' | 'mountain' = 'valley'): Op => ({
  kind: 'fold', id, title, hint,
  folds: [{ name: id, a: v2(...a), b: v2(...b), moving: v2(...moving), sense, ...(only ? { only } : {}) }],
});
const turn = (id: string, title: string, hint: string): Op => ({ kind: 'turn', id, title, hint });

export interface BlouseParams {
  /** Width of each prepared edge strip (sheet units): the cuffs. */
  edge: number;
  /** Gate folds at x = +-panel: half the body width. */
  panel: number;
  /** Second point of each sleeve hinge (right side; mirrored). The hinge starts at (panel, -1). */
  sleeve: Point;
  /** Collar: hinge from (panel, 1) to this point (right side). */
  collar: Point;
  /** Shoulder slope: from (panel, shoulderLow) to (shoulderTop, 1). */
  shoulderLow: number; shoulderTop: number;
  /** Body fold height (sheet y). */
  body: number;
  /** Which way the edge strips turn: onto the print (they show, as the camp shirt's cuffs) or behind it. */
  edgeSide?: 'shown' | 'hidden';
  /** Leave out the shoulder slopes (and the turn that serves them). */
  squareShoulders?: boolean;
  /** Slope the shoulders straight after the gate folds, through fewer layers. */
  shouldersFirst?: boolean;
}

/** These values reproduce the shipped camp shirt exactly (the study checks this). */
export const CAMP_PROPORTIONS: BlouseParams = { edge: .08, panel: .5, sleeve: [0, -.1], collar: [.08, .82], shoulderLow: .62, shoulderTop: .22, body: -.21 };

/** The rain-doorway blouse: a narrower body (gate folds at 0.4), the sleeves
 * shortened by wide edge strips folded behind, the body raised from higher so
 * the sleeves start at the shoulders, and the sleeve hinges steepened so each
 * sleeve hangs along her upper arm (26 degrees out from vertical). The shoulder
 * slopes are left out: through the wider strips they fold more layers than the
 * hinge check allows (0.0495 against 0.044). Sized for a
 * 21 cm square on the rain doll. */
export const RAIN_BLOUSE: BlouseParams = { edge: .28, panel: .4, sleeve: [.135, -.576], collar: [.08, .84], shoulderLow: .9, shoulderTop: .2, body: -.06, edgeSide: 'hidden', squareShoulders: true };
export const DEFAULT_BLOUSE = RAIN_BLOUSE;

/** The camp shirt's sequence with its proportions opened up as parameters: the
 * study's starting point for a short-sleeved blouse sized to the doll. */
export function buildBlouse(q: BlouseParams = DEFAULT_BLOUSE): Construction {
  const e = 1 - q.edge, p = q.panel, [sx, sy] = q.sleeve, [cx, cy] = q.collar;
  return {
    name: q.edgeSide === 'hidden' ? 'Short-sleeved blouse (study)' : 'Camp-shirt proportions (study)',
    meta: { top: 1, shoulderPoint: v2(-p, q.shoulderLow), sleeveCutDir: v2(1, 0) },
    ops: [
      fold('blouse-edge-left', q.edgeSide === 'hidden' ? 'Fold back the first wide edge' : 'Prepare the first cuff edge', q.edgeSide === 'hidden' ? 'Fold a wide strip of the left edge behind. It sets the sleeve length and stays hidden.' : 'Turn a strip of the left edge onto the print.', [-e, -1.5], [-e, 1.5], [-1, 0], undefined, q.edgeSide === 'hidden' ? 'mountain' : 'valley'),
      fold('blouse-edge-right', q.edgeSide === 'hidden' ? 'Fold back the matching edge' : 'Prepare the matching cuff edge', 'Turn the opposite strip to match.', [e, -1.5], [e, 1.5], [1, 0], undefined, q.edgeSide === 'hidden' ? 'mountain' : 'valley'),
      turn('blouse-reverse', 'Put the prepared edges underneath', 'Turn over before the gate folds.'),
      fold('blouse-panel-left', 'Bring in the first panel', 'Fold the left side to the centre.', [-p, -1.5], [-p, 1.5], [-1, 0]),
      fold('blouse-panel-right', 'Bring in the matching panel', 'Fold the right side to meet it.', [p, -1.5], [p, 1.5], [1, 0]),
      ...(q.squareShoulders || !q.shouldersFirst ? [] : [
        turn('blouse-shoulder-back', 'Turn over to shape the shoulders', 'Keep the collar underneath.'),
        fold('blouse-shoulder-left', 'Slope the first shoulder', 'Turn the upper outer corner onto the back.', [-p, q.shoulderLow], [-q.shoulderTop, 1], [-p, 1]),
        fold('blouse-shoulder-right', 'Slope the other shoulder', 'Match the slope.', [p, q.shoulderLow], [q.shoulderTop, 1], [p, 1]),
        turn('blouse-front', 'Return to the collar and sleeves', 'One broad fold raises the body.'),
      ]),
      fold('blouse-sleeve-left', 'Open the first sleeve corner', 'Lift only the lower corner of the left panel, pivoting at the foot of its side fold.', [-p, -1], [-sx, sy], [-(3 * p - e) / 2, -1], 'blouse-panel-left'),
      fold('blouse-sleeve-right', 'Open the other sleeve corner', 'Open the matching corner.', [p, -1], [sx, sy], [(3 * p - e) / 2, -1], 'blouse-panel-right'),
      fold('blouse-collar-left', 'Turn out the first collar point', 'Lift only the upper inner corner of the left panel.', [-p, 1], [-cx, cy], [-cx, 1], 'blouse-panel-left'),
      fold('blouse-collar-right', 'Turn out the matching collar point', 'Fold the other inner corner outward.', [p, 1], [cx, cy], [cx, 1], 'blouse-panel-right'),
      ...(q.squareShoulders || q.shouldersFirst ? [] : [
        turn('blouse-shoulder-back', 'Turn over to shape the shoulders', 'Keep the collar underneath.'),
        fold('blouse-shoulder-left', 'Slope the first shoulder', 'Turn the upper outer corner onto the back.', [-p, q.shoulderLow], [-q.shoulderTop, 1], [-p, 1]),
        fold('blouse-shoulder-right', 'Slope the other shoulder', 'Match the slope.', [p, q.shoulderLow], [q.shoulderTop, 1], [p, 1]),
        turn('blouse-front', 'Return to the collar and sleeves', 'One broad fold raises the body.'),
      ]),
      fold('blouse-body', 'Raise the body below the collar', 'Lift the lower part as one stack.', [-1.5, q.body], [1.5, q.body], [0, -1]),
    ],
  };
}
