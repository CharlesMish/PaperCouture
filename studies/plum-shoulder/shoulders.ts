import type { BoardItem, FrozenPiece } from '../../src/board/model';
import deeper from './deeper-shoulder-top.json';

/** The Cross-wrap top's shoulder: its two `wrap-shoulder` folds turn the outer
 * top corners behind the front along a sloping crease. As shipped, the crease
 * runs from (∓0.60, 0.68) to (∓0.43, 1) in the square's own coordinates
 * (half-square units, so 1 is 9 cm on the 18 cm Oat square). On the doll that
 * sloping edge stands 3 px at 200 px per unit (0.8 cm at her 1.75 m scale)
 * outside her arm, while the capelet, fitted at her neck, follows the arm line.
 *
 * The proposed construction moves each crease parallel to itself by
 * `SHOULDER_INSET` towards the middle: 0.0175 of a half-square in x, 1.6 mm
 * across the 18 cm paper. It still starts on the side edge and ends on the top
 * edge, and it is still one valley fold of the same corner. Nothing else in
 * the sequence changes. */
export const SHOULDER_INSET = 0.0175;
export const SHIPPED_CREASE = { a: [.60, .68], b: [.43, 1] } as const;
export function shoulderCrease(inset: number) {
  const slope = (SHIPPED_CREASE.b[1] - SHIPPED_CREASE.a[1]) / (SHIPPED_CREASE.a[0] - SHIPPED_CREASE.b[0]);
  return { a: [SHIPPED_CREASE.a[0], SHIPPED_CREASE.a[1] - slope * inset], b: [SHIPPED_CREASE.b[0] - inset, 1] } as const;
}

/** The deeper-shoulder top, folded through the workshop's own buttons from the
 * proposed construction in Oat linen at 18 cm, then pinned (see the README).
 * Its folded geometry is in sheet coordinates; only the shoulder corners differ
 * from the shipped top. `scripts/check-plum-shoulder.ts` proves both captures
 * are exactly the engine's folds of their constructions. */
export const DEEPER_TOP = deeper as unknown as FrozenPiece;

export interface ShoulderFold { id: 'shipped' | 'deeper'; name: string; summary: string }
export const SHOULDER_FOLDS: readonly ShoulderFold[] = [
  { id: 'shipped', name: 'Shipped shoulder fold', summary: 'The Oat top as folded today. Its sloping shoulders stand 0.8 cm proud of her arms, so a line of Oat shows beside the capelet.' },
  { id: 'deeper', name: 'Deeper shoulder fold', summary: 'The same top with each shoulder corner folded 1.6 mm deeper. Its shoulders follow her arms, and the capelet covers them.' },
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
 * captures share vertex for vertex except at the shoulder corners. */
export function withShoulder(top: BoardItem, index: 0 | 1, shipped: FrozenPiece): BoardItem | undefined {
  const from = shoulderOf(top, shipped);
  if (from < 0 || !sameParts(top.snapshot, shipped) || !sameParts(shipped, DEEPER_TOP)) return;
  const geometries = structuredClone((index ? DEEPER_TOP : shipped).geometries);
  return { ...top, snapshot: { ...top.snapshot, geometries } };
}
