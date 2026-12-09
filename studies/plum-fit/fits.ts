import type { BoardItem } from '../../src/board/model';

/** Fit candidates for the Plum outfit's waist. Each changes only the skirt's
 * placement and, for one, its paper size, using the existing folds. The doll,
 * pose, top, capelet, prints and scenery stay exactly as they are, so a
 * difference between candidates comes from that change alone. */
export interface Fit { id: string; name: string; summary: string; centre: boolean; skirtCm?: number }
export const FITS: readonly Fit[] = [
  { id: 'current', name: 'Current fit', summary: 'The skirt as placed today.', centre: false },
  { id: 'centred', name: 'Centred waistband', summary: 'The same skirt, moved so its waistband is centred on her.', centre: true },
  { id: 'centred-21', name: 'Centred, 21 cm skirt', summary: 'Centred, and folded from a 21 cm square so the band overlaps the top a little at each side.', centre: true, skirtCm: 21 },
];

type Snapshot = { geometries: { position: number[] }[]; parts: { geometry?: number; matrix: number[] }[] };
function points(item: Pick<BoardItem, 'snapshot'>) {
  const s = item.snapshot as unknown as Snapshot, out: [number, number][] = [];
  for (const part of s.parts) {
    if (part.geometry == null) continue;
    const g = s.geometries[part.geometry].position, m = part.matrix;
    for (let i = 0; i < g.length; i += 3) out.push([m[0] * g[i] + m[4] * g[i + 1] + m[8] * g[i + 2] + m[12], m[1] * g[i] + m[5] * g[i + 1] + m[9] * g[i + 2] + m[13]]);
  }
  return out;
}
/** The skirt's waistband about its own origin: the span of paper within 0.02
 * units of its top edge, and that span's centre. */
export function waistband(item: Pick<BoardItem, 'snapshot'>) {
  const p = points(item), top = Math.max(...p.map(q => q[1])), band = p.filter(q => q[1] > top - .02).map(q => q[0]);
  const left = Math.min(...band), right = Math.max(...band);
  return { top, left, right, centre: (left + right) / 2, width: right - left };
}
/** The skirt for a fit, from the original skirt item. `resize` is the
 * workshop's own `resizeSnapshot`; the waistband (upper edge) stays where it
 * was, as the stage's resize keeps it. */
export function fittedSkirt(original: BoardItem, fit: Fit, resize: (snapshot: BoardItem['snapshot'], ratio: number) => BoardItem['snapshot'] | undefined): BoardItem {
  let item: BoardItem = structuredClone(original);
  if (fit.skirtCm && fit.skirtCm !== original.paperSize!.sideCm) {
    const ratio = fit.skirtCm / original.paperSize!.sideCm, top = waistband(original).top, snapshot = resize(original.snapshot, ratio);
    if (!snapshot) throw new Error(`No ${fit.skirtCm} cm skirt`);
    item = { ...item, snapshot, paperSize: { ...item.paperSize!, sideCm: fit.skirtCm }, y: item.y + top * (1 - ratio) };
  }
  // The doll stands at x = 0 in the board: put the band's centre there.
  if (fit.centre) item.x = -waistband(item).centre;
  return item;
}
/** Which fit an arrangement's skirt matches, if any. */
export function fitOf(skirt: BoardItem, candidates: BoardItem[]) {
  return candidates.findIndex(c => Math.abs(c.x - skirt.x) < 1e-9 && Math.abs(c.y - skirt.y) < 1e-9 && c.paperSize?.sideCm === skirt.paperSize?.sideCm
    && JSON.stringify(c.snapshot) === JSON.stringify(skirt.snapshot));
}
