import type { BoardItem, FrozenPiece } from '../../src/board/model';
import deeper from './deeper-shoulder-top.json';
import { WRAP_SHOULDER_INSET, wrapShoulderCrease } from '../../src/fold/outfitCollection';

/** The Cross-wrap top's shoulder folds turn the outer top corners behind the
 * front along a sloping crease (`wrapShoulderCrease` in
 * src/fold/outfitCollection.ts). With the classic crease, (∓0.60, 0.68) to
 * (∓0.43, 1) in half-square units, the sloping edge stands 3 px at 200 px per
 * unit (0.8 cm at her 1.75 m scale) outside her arm, while the capelet, fitted
 * at her neck, follows the arm line. The deeper crease is the same fold moved
 * `SHOULDER_INSET` inwards: 1.6 mm across the 18 cm paper. The fold recipe
 * records which one a top was folded with (`shoulder`). */
export const SHOULDER_INSET = WRAP_SHOULDER_INSET.deeper;
export const SHIPPED_CREASE = wrapShoulderCrease('classic');
export const shoulderCrease = (inset: number) => inset === SHOULDER_INSET ? wrapShoulderCrease('deeper') : inset === 0 ? SHIPPED_CREASE : (() => { throw new Error('Unrecorded shoulder inset'); })();

/** The deeper-shoulder top, folded through the workshop's own buttons
 * (`?design=wrap-top&shoulder=deeper&paper=oat-linen`) at 18 cm and pinned.
 * Its folded geometry is in sheet coordinates; only the shoulder corners differ
 * from the shipped top. `scripts/check-plum-shoulder.ts` proves both captures
 * are exactly the engine's folds of their constructions. */
export const DEEPER_TOP = deeper as unknown as FrozenPiece;

export interface ShoulderFold { id: 'shipped' | 'deeper'; name: string; summary: string }
export const SHOULDER_FOLDS: readonly ShoulderFold[] = [
  { id: 'shipped', name: 'Classic shoulder fold', summary: 'The Oat top as the scene first shipped it. Its sloping shoulders stand 0.8 cm proud of her arms, so a line of Oat shows beside the capelet.' },
  { id: 'deeper', name: 'Deeper shoulder fold', summary: 'The same top with each shoulder corner folded 1.6 mm deeper, as fresh Plum arrangements now start. Its shoulders follow her arms, and the capelet covers them.' },
];

const sameGeometry = (a: FrozenPiece, b: FrozenPiece) => a.geometries.length === b.geometries.length
  && a.geometries.every((g, i) => g.position.length === b.geometries[i].position.length && g.position.every((v, j) => v === b.geometries[i].position[j]));
const sameParts = (a: FrozenPiece, b: FrozenPiece) => a.parts.length === b.parts.length && a.parts.every((p, i) => p.geometry === b.parts[i].geometry && p.material === b.parts[i].material && p.kind === b.parts[i].kind);

/** Which shoulder fold a top carries: 0 shipped, 1 deeper, −1 neither (a
 * different fold, such as one returned from Refold with another design). Sizes
 * and prints do not matter: a resize changes only matrices, a print only
 * materials. */
export function shoulderOf(top: BoardItem, shipped: FrozenPiece) {
  return sameGeometry(top.snapshot, shipped) ? 0 : sameGeometry(top.snapshot, DEEPER_TOP) ? 1 : -1;
}

/** The same top with the other shoulder fold. The top keeps its place, size,
 * print and tilt: only the folded sheet geometry is exchanged, which the two
 * captures share vertex for vertex except at the shoulder corners. The fold
 * recipe records the deeper shoulders, so Refold, resizing and a new paper
 * keep them; a top with the shipped fold keeps the recipe it had, or none. */
export function withShoulder(top: BoardItem, index: 0 | 1, shipped: FrozenPiece): BoardItem | undefined {
  const from = shoulderOf(top, shipped);
  if (from < 0 || !sameParts(top.snapshot, shipped) || !sameParts(shipped, DEEPER_TOP)) return;
  const geometries = structuredClone((index ? DEEPER_TOP : shipped).geometries);
  const { shoulder: _, ...recipe } = top.foldRecipe ?? { design: 'wrap-top' };
  const foldRecipe = index ? { ...recipe, shoulder: 'deeper' } : top.foldRecipe?.shoulder === 'deeper' ? recipe : top.foldRecipe;
  return { ...top, snapshot: { ...top.snapshot, geometries }, ...(foldRecipe ? { foldRecipe } : {}) };
}
