import type { Construction } from './construction';
import type { Op } from './engine';
import { v2 } from './geometry';
import { buildSensu, radialPleatSpec, sensuGeometry } from './sensu';

export type UmbrellaState = 'open' | 'closed';

/** Both canopy arrangements retain one square. The open half-octagon has
 * visible radial pleats; the closed bundle uses the full length of the sheet. */
export function buildUmbrellaCanopy(state: UmbrellaState = 'open'): Construction {
  if (state === 'closed') return buildClosedCanopy();
  const fan = buildSensu({ pleats: 4, halfSpread: 82, side: 'reverse' });
  const g = sensuGeometry({ pleats: 4, halfSpread: 82, side: 'print' });
  const ops: Op[] = fan.ops.map((op,index) => ({ ...op,
    id: op.id.replace('sensu', 'umbrella'),
    title: op.title,
    hint: index < 2 ? op.hint.replaceAll('rivet', 'centre of the lower edge').replaceAll('fan', 'canopy')
      : `Pleat both sides from the outer edge toward the middle. The paired folds bring the canopy to a broad arch.`,
    ...(op.kind === 'collapse' ? { collapse: radialPleatSpec(g, g.n - 1 - (index - 2)) } : {}),
  }));
  ops[0].hint = 'Reverse side up. Fold the bottom edge up to meet the top edge. The pleats will be revealed when the canopy is turned over.';
  ops.unshift({kind:'turn',id:'umbrella-start',title:'Put the print underneath',hint:'Begin with the reverse facing you so the pleats will be visible on the outside.'});
  ops.push({kind:'turn',id:'umbrella-canopy-reveal',title:'Turn the canopy over',hint:'The pleated face is now on the outside, ready to place above the handle.'});
  return { name: 'Umbrella canopy', ops,
    meta: { top: 1, shoulderPoint: v2(0, 1), sleeveCutDir: v2(1, 0) } };
}

/** The closed study uses the full square's length. The short fan leaf left
 * most of the shaft bare; this cupboard-fold bundle covers it down to the grip.
 * This is a separate authored arrangement, not a continuous closing mechanism. */
function buildClosedCanopy(): Construction {
  const ops: Op[] = [{kind:'turn',id:'umbrella-start',title:'Put the print underneath',hint:'The print will face out after the bundle is folded.'}];
  for (const [index, x] of [.5, .25].entries()) ops.push({
    kind: 'fold', id: `umbrella-bundle-${index}`, title: index ? 'Narrow the bundle' : 'Fold the sides behind',
    hint: 'Fold the sides inward along the guides, keeping the full length of the square.',
    folds: [-1, 1].map(side => ({ name: `umbrella-bundle-${index}-${side}`,
      a: v2(side * x, -1.5), b: v2(side * x, 1.5), moving: v2(side, 0), sense: 'valley' as const })),
  });
  ops.push({ kind: 'fold', id: 'umbrella-bundle-tip', title: 'Taper the pointed tip',
    hint: 'Fold the two top corners inward so they meet at the tip.',
    folds: [-1, 1].map(side => ({ name: `umbrella-bundle-tip-${side}`,
      a: v2(0, 1), b: v2(side * .25, .75), moving: v2(side * .25, 1), sense: 'valley' as const })),
  }, { kind: 'fold', id: 'umbrella-bundle-hem', title: 'Turn up the lower edge',
    hint: 'Fold the bottom edge up. The long bundle will cover the shaft almost to the hand.',
    folds: [{ name: 'umbrella-bundle-hem', a: v2(-1, -.65), b: v2(1, -.65), moving: v2(0, -1), sense: 'valley' }],
  });
  ops.push({kind:'turn',id:'umbrella-bundle-reveal',title:'Turn the bundle over',hint:'Place the long folded canopy over the shaft, with its pointed tip uppermost.'});
  return { name: 'Umbrella canopy, closed', ops, meta: { top: 1, shoulderPoint: v2(0,1), sleeveCutDir: v2(1,0) } };
}

/** A second square forms a slender strip and an upward-returning J.
 * The hook still needs a physical trial: its layered bends exceed eight layers. */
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
      folds: [{ name: 'umbrella-elbow', a: v2(-1,-1.35), b: v2(1,.65), moving: v2(0,-1), sense: 'valley' }] },
    { kind: 'fold', id: 'umbrella-hook', title: 'Turn the tip up', hint: 'Fold the far tip up along the second diagonal. Place the top of this handle behind the middle of the canopy.',
      folds: [{ name: 'umbrella-hook', a: v2(-1.33,.65), b: v2(.67,-1.35), moving: v2(-1,-.35), sense: 'valley' }] },
    { kind: 'turn', id: 'umbrella-stick-reveal', title: 'Turn the handle over', hint: 'The folded strip and its hooked tip are ready to place behind the canopy.' },
  );
  return { name: 'Umbrella handle', ops, meta: { top: 1, shoulderPoint: v2(0,1), sleeveCutDir: v2(1,0) } };
}
