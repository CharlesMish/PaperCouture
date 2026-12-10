import saved from './garments.json';
import { parseBoard, type BoardState, type BoardItem } from '../../src/board/model';
import { PAPERS } from '../../src/papers';
import { clamp, clampLoose, type Arrangement } from '../plum-stage/units';
import { board as rainBoard, PARTS as RAIN_PARTS, LABELS as RAIN_LABELS, LAY_SPOTS as RAIN_SPOTS, bounded } from '../rain/model';

/** The rain doorway's own outfit, untouched, with two spare tops for the same
 * doll: the Short-sleeved blouse (the candidate) and the Lapel vest. Each is an
 * ordinary workshop garment with its own fold recipe, folded through the app
 * by scripts/build-rain-blouse-garments.cjs. The rain study's parts keep their
 * places in the list, so its projection, umbrella and resize rules still apply. */
export const PARTS = [...RAIN_PARTS, 'blouse', 'vest'];
export const LABELS: Record<string, string> = { ...RAIN_LABELS, blouse: 'Short-sleeved blouse', vest: 'Lapel vest' };
export const SAVE_KEY = 'paper-couture:rain-blouse-study:1';
type Garment = Pick<BoardItem, 'title' | 'snapshot' | 'foldRecipe' | 'paperSize'>;
const garments = saved as unknown as Record<'blouse' | 'vest', Garment>;
/** Where each spare top sits when worn, from her centre line (board units).
 * The blouse's upper edge is at 1.00 and the vest's at 1.02: the heights found
 * in the tops study. Both are centred on her. */
const WORN = { blouse: { x: 0, y: .4435 }, vest: { x: 0, y: .425 } };
export function board(): BoardState {
  const b = rainBoard();
  for (const name of ['blouse', 'vest'] as const)
    b.items.push({ ...structuredClone(garments[name]), id: `rain-blouse-study:${name}`, ...WORN[name], tilt: 0 } as BoardItem);
  return b;
}
export const LOOSE_AREA = { minX: 150, maxX: 1120, minY: 300, maxY: 760 };
/** Every piece has its own place beside her, so the spare tops and anything she
 * takes off stay reachable. The rain study's spots are kept for its own pieces. */
export const LAY_SPOTS = { ...RAIN_SPOTS, shirt: { x: 940, y: 610 }, blouse: { x: 1100, y: 385 }, vest: { x: 1114, y: 600 } };
/** The original rain opening: she wears the camp-collar shirt. The blouse and
 * the vest lie beside her. */
export const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: 715, depth: 0 },
  worn: Object.fromEntries(PARTS.map(p => [p, RAIN_PARTS.includes(p)])), loose: structuredClone(LAY_SPOTS) });

/** The one waist correction offered: the scene centres the skirt's paper on
 * her, but the wrap skirt's waistband sits 0.123 board units to one side of
 * that (the Plum waist study's fit A measures the same fold). Sliding the skirt
 * this far puts the waistband under her centre. Nothing is resized or refolded.
 *
 * The offset is a fixed measurement of the opening skirt: this fold from this
 * square. It is not recomputed. Once the skirt is resized or refolded its
 * waistband is somewhere else, so the button stops offering to centre it and
 * says why; it can still put a slid skirt back where the scene placed it. */
export const WAISTBAND_SHIFT = -.123;
const SKIRT = PARTS.indexOf('skirt'), OPENING_SKIRT = rainBoard().items[SKIRT], SKIRT_X = OPENING_SKIRT.x;
/** The same fold from the same square as the skirt the offset was measured on. Its paper may differ. */
export const isOpeningSkirt = (a: Arrangement) => JSON.stringify(a.items[SKIRT].foldRecipe) === JSON.stringify(OPENING_SKIRT.foldRecipe)
  && a.items[SKIRT].paperSize?.sideCm === OPENING_SKIRT.paperSize?.sideCm;
/** Slid by the offset, whatever skirt it now is. */
export const skirtSlid = (a: Arrangement) => Math.abs(a.items[SKIRT].x - (SKIRT_X + WAISTBAND_SHIFT)) < 1e-9;
/** True only where the offset is known to centre the waistband. */
export const skirtCentred = (a: Arrangement) => skirtSlid(a) && isOpeningSkirt(a);
export const waistbandLabel = (a: Arrangement) => skirtSlid(a) ? 'Skirt back where the scene placed it'
  : isOpeningSkirt(a) ? 'Centre the skirt’s waistband' : 'Waistband offset: opening skirt only';
export function toggleWaistband(a: Arrangement): string {
  const slid = skirtSlid(a);
  if (!slid && !isOpeningSkirt(a))
    return 'Not moved. The 1.2 cm offset was measured on the opening skirt (20 cm, original wrap, narrow band). This skirt has been resized or refolded, so its waistband is somewhere else. Undo or Restore opening brings the opening skirt back.';
  // A new list, so the doll rebuilds. Only the skirt's sideways place changes.
  a.items = a.items.map((item, i) => i === SKIRT ? { ...item, x: SKIRT_X + (slid ? 0 : WAISTBAND_SHIFT) } : item);
  return slid ? 'The skirt is back where the rain scene first placed it, its paper centred on her.'
    : 'The skirt slides 1.2 cm so its waistband is centred under her. Its size and fold are unchanged.';
}

export function readArrangement(raw: string | null): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 2 || !['flat', 'stage'].includes(a.mode) || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const p of PARTS) if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose?.[p]?.y)) return;
    const original = board();
    const items = parseBoard(JSON.stringify({ ...original, items: a.items }), PAPERS.map(p => p.id)).items;
    // Every slot keeps its own piece and design: a blouse stays a blouse through paper, size and Refold.
    if (items.length !== PARTS.length || items.some((i, n) => i.id !== original.items[n].id || i.foldRecipe?.design !== original.items[n].foldRecipe?.design || !i.paperSize)) return;
    return { version: 2, items, mode: a.mode, doll: bounded(a.doll.x, a.doll.depth), worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])), loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], LOOSE_AREA)])) };
  } catch { return; }
}
export { clamp };
