import source from '../../src/scenes/the-first-plum-blossom.board.json?raw';
import historical from './historical-garments.json';
import { parseBoard, type BoardItem, type BoardState } from '../../src/board/model';
import { PAPERS } from '../../src/papers';

/** The Plum doll's three workshop garments, shared by the pavilion and gate
 * studies. Each study keeps its own arrangement and save; the garment records
 * are the workshop's own `BoardItem`s, edited by the same resize and Refold. */
export const originalBoard = (): BoardState => JSON.parse(source);
export const originalItems = (): BoardItem[] => originalBoard().items.map((item, i) => ({ ...item, x: i === 2 ? 0 : item.x }));
/** The garments exactly as the scene first shipped them, frozen: the Cross-wrap
 * top with classic shoulders, the skirt in its earlier place (`EARLIER_SKIRT_X`)
 * and the capelet. Rebuilding the scene never changes them. They are the
 * garments of the pavilion's oldest saves and the fixed evidence of the waist
 * and shoulder studies. */
export const historicalItems = (): BoardItem[] => structuredClone((historical as unknown as { items: BoardItem[] }).items).map((item, i) => ({ ...item, x: i === 2 ? 0 : item.x }));
/** The garments as they were before the skirt was centred and the shoulders deepened. */
export const earlierItems = historicalItems;
export * from './units';
import { PARTS, clampLoose, type Area, type Arrangement, type DollPlace } from './units';

/** Validate a stored arrangement. `legacy` accepts the pavilion's version 1,
 * which stored placements only and restores the garments as they were then
 * (`historicalItems`), not today's scene garments. Version 2 stores its own
 * garments, so an existing arrangement is never recentred or refolded. */
export function readStored(raw: string | null, o: { legacy: boolean; loose: Area; doll: (d: DollPlace) => DollPlace }): Arrangement | undefined {
  try {
    const a = JSON.parse(raw ?? 'null');
    if (!(o.legacy ? [1, 2] : [2]).includes(a?.version) || !['flat', 'stage'].includes(a.mode)
      || !Number.isFinite(a.doll?.x) || !Number.isFinite(a.doll?.depth)) return;
    for (const part of PARTS) if (typeof a.worn?.[part] !== 'boolean'
      || !Number.isFinite(a.loose?.[part]?.x) || !Number.isFinite(a.loose?.[part]?.y)) return;
    const items = a.version === 1 ? earlierItems() : parseBoard(JSON.stringify({ ...originalBoard(), items: a.items }), PAPERS.map(p => p.id)).items;
    const originals = originalItems();
    if (items.length !== 3 || items.some((item, i) => item.id !== originals[i].id || item.foldRecipe?.design !== originals[i].foldRecipe?.design || !item.paperSize)) return;
    return { version: 2, items, mode: a.mode, doll: o.doll({ x: a.doll.x, depth: a.doll.depth }),
      worn: Object.fromEntries(PARTS.map(p => [p, a.worn[p]])) as Arrangement['worn'],
      loose: Object.fromEntries(PARTS.map(p => [p, clampLoose(a.loose[p], o.loose)])) as Arrangement['loose'] };
  } catch { return; }
}
