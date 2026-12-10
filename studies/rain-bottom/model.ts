import savedBottoms from './garments.json';
import savedTops from '../rain-blouse/garments.json';
import { parseBoard, type BoardState, type BoardItem } from '../../src/board/model';
import { PAPERS } from '../../src/papers';
import { clampLoose, type Arrangement } from '../plum-stage/units';
import { board as rainBoard, LAY_SPOTS as RAIN_SPOTS, bounded } from '../rain/model';
import { WAISTBAND_SHIFT } from '../rain-blouse/model';

/** A Little Rain: how the Short-sleeved blouse meets a bottom. The rain doll,
 * her boots, umbrella and doorway are the rain study's own; she wears the
 * blouse from the Rain blouse study, unchanged. Two bottoms exist: the scene's
 * wrap skirt and the Pleated skirt, both ordinary workshop garments.
 *
 * Worn paper stacks in list order, as on the pinboard, so whether a bottom
 * lies under the blouse or over its hem is decided by its place in the list.
 * The wardrobe therefore has two bottom places, one before the blouse and one
 * after it, and an arrangement says which bottom is in which. The boots and the
 * umbrella keep the rain study's list positions, which its projection and
 * umbrella rules use. */
export const PARTS = ['under', 'blouse', 'leftBoot', 'rightBoot', 'umbrella', 'over'];
export const LABELS: Record<string, string> = { under: 'Bottom under the blouse', blouse: 'Short-sleeved blouse', leftBoot: 'Left boot', rightBoot: 'Right boot', umbrella: 'Umbrella', over: 'Bottom over the blouse’s hem' };
export const SAVE_KEY = 'paper-couture:rain-bottom-study:1';
const UNDER = 0, BLOUSE = 1, OVER = 5;
type Garment = Pick<BoardItem, 'title' | 'snapshot' | 'foldRecipe' | 'paperSize'>;
const blouse = (savedTops as unknown as Record<'blouse', Garment>).blouse, pleats = (savedBottoms as unknown as Record<'pleats', Garment>).pleats;

/** Where each piece sits when worn, from her centre line (board units; one
 * board unit is 10 cm of paper).
 * - The wrap skirt is the scene's own, at the scene's height, slid 0.123 so
 *   its waistband is centred on her: the Rain blouse study's correction.
 * - The Pleated skirt is symmetric. Its upper edge is at the wrap skirt's
 *   height, -0.015: from 16 cm it is 1.104 tall, so its middle is 0.552 lower.
 * - The blouse is where the Rain blouse study puts it, upper edge at 1.00. */
export const SKIRT_UPPER_EDGE = -.015;
const WORN = { blouse: { x: 0, y: .4435 }, pleats: { x: 0, y: SKIRT_UPPER_EDGE - .552 } };
export function board(): BoardState {
  const b = rainBoard(), [skirt, , leftBoot, rightBoot, umbrella] = b.items;
  b.items = [{ ...skirt, x: skirt.x + WAISTBAND_SHIFT },
    { ...structuredClone(blouse), id: 'rain-bottom-study:blouse', ...WORN.blouse, tilt: 0 } as BoardItem,
    leftBoot, rightBoot, umbrella,
    { ...structuredClone(pleats), id: 'rain-bottom-study:pleats', ...WORN.pleats, tilt: 0 } as BoardItem];
  return b;
}
export const LOOSE_AREA = { minX: 150, maxX: 1120, minY: 300, maxY: 760 };
/** One spot beside her for whichever skirt she is not wearing; the boots and umbrella keep the rain study's spots. */
export const LAY_SPOTS = { under: { x: 1030, y: 560 }, blouse: { x: 1090, y: 340 }, leftBoot: RAIN_SPOTS.leftBoot, rightBoot: RAIN_SPOTS.rightBoot, umbrella: RAIN_SPOTS.umbrella, over: { x: 1030, y: 560 } };

/** The three arrangements compared. Each names the bottom she wears and
 * whether it lies under the blouse or over its hem. */
export const ARRANGEMENTS = [
  { id: 'overlap', bottom: 'skirt', over: false, name: 'Wrap skirt, blouse over it',
    note: 'The baseline: the blouse hangs over the wrap skirt’s centred waistband.' },
  { id: 'tucked', bottom: 'skirt', over: true, name: 'Wrap skirt over the blouse’s hem',
    note: 'The same skirt in the same place, stacked over the blouse’s hem: the blouse reads as tucked in.' },
  { id: 'pleated', bottom: 'pleats', over: true, name: 'Pleated skirt over the blouse’s hem',
    note: 'The Pleated skirt from a 16 cm square, its plum waistband over the blouse’s hem.' },
] as const;
export type ArrangementId = typeof ARRANGEMENTS[number]['id'];
const designOf = (item: BoardItem) => item.foldRecipe?.design;
/** Which arrangement she is in, if it is one of the three. */
export function current(a: Arrangement): ArrangementId | undefined {
  if (a.worn.under === a.worn.over) return;
  const slot = a.worn.over ? OVER : UNDER, design = designOf(a.items[slot]);
  return ARRANGEMENTS.find(r => r.over === a.worn.over && r.bottom === design)?.id;
}
/** Put the two bottoms in the places an arrangement needs and dress her in the
 * one it names. The bottoms themselves, with any new paper, size or fold, are
 * moved, not rebuilt. The blouse, boots, umbrella and her place are untouched. */
export function arrange(a: Arrangement, id: ArrangementId): string {
  const want = ARRANGEMENTS.find(r => r.id === id)!, bottoms = [a.items[UNDER], a.items[OVER]];
  const worn = bottoms.find(item => designOf(item) === want.bottom)!, spare = bottoms.find(item => item !== worn)!;
  // A new list, so the doll rebuilds.
  a.items = a.items.map((item, i) => i === (want.over ? OVER : UNDER) ? worn : i === (want.over ? UNDER : OVER) ? spare : item);
  a.worn = { ...a.worn, under: !want.over, over: want.over };
  a.loose = { ...a.loose, [want.over ? 'under' : 'over']: { ...LAY_SPOTS.under } };
  return want.note;
}
export const opening = (): Arrangement => ({ version: 2, items: board().items, mode: 'stage', doll: { x: 715, depth: 0 },
  worn: { under: true, blouse: true, leftBoot: true, rightBoot: true, umbrella: true, over: false }, loose: structuredClone(LAY_SPOTS) });

export function readArrangement(raw: string | null): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (a?.version !== 2 || !['flat', 'stage'].includes(a.mode) || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const p of PARTS) if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose?.[p]?.y)) return;
    const original = board();
    const items = parseBoard(JSON.stringify({ ...original, items: a.items }), PAPERS.map(p => p.id)).items;
    if (items.length !== PARTS.length || items.some(i => !i.paperSize)) return;
    // The blouse, boots and umbrella keep their places and designs. The two bottom places hold the two bottoms, either way round.
    for (const n of [BLOUSE, 2, 3, 4]) if (items[n].id !== original.items[n].id || designOf(items[n]) !== designOf(original.items[n])) return;
    const key = (i: BoardItem) => `${i.id}|${designOf(i)}`, bottoms = [original.items[UNDER], original.items[OVER]].map(key).sort();
    if (JSON.stringify([items[UNDER], items[OVER]].map(key).sort()) !== JSON.stringify(bottoms)) return;
    return { version: 2, items, mode: a.mode, doll: bounded(a.doll.x, a.doll.depth), worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])), loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], LOOSE_AREA)])) };
  } catch { return; }
}
