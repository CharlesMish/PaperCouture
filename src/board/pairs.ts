import type { BoardItem, BoardState } from './model';
import { type GarmentId } from '../fold/garments';
import { findPaper } from '../papers';
import { resizeSnapshot } from './snapshot';

const OPPOSITE: Partial<Record<GarmentId, GarmentId>> = {
  'mitten-left': 'mitten-right', 'mitten-right': 'mitten-left',
  'boot-left': 'boot-right', 'boot-right': 'boot-left',
};
export function pairCandidate(board: BoardState, item?: BoardItem): BoardItem | undefined {
  const opposite = item?.foldRecipe && OPPOSITE[item.foldRecipe.design];
  if (!item || !opposite || !item.paperSize) return;
  // An explicit pair keeps its identity when another pair is pinned. Never
  // guess between several loose left/right pieces on an older saved board.
  const members = item.pair ? board.items.filter(i => i.pair?.id === item.pair!.id) : [];
  if (item.pair) return members.length === 2 ? members.find(i => i !== item && i.foldRecipe?.design === opposite && i.paperSize) : undefined;
  const same = board.items.filter(i => !i.pair && i.foldRecipe?.design === item.foldRecipe!.design);
  const other = board.items.filter(i => !i.pair && i.foldRecipe?.design === opposite && i.paperSize);
  return same.length === 1 && other.length === 1 ? other[0] : undefined;
}
export function matchedPartner(board: BoardState, item: BoardItem) {
  const other = pairCandidate(board, item);
  return item.pair?.matched && other?.pair?.matched ? other : undefined;
}

/** These four folds have no shape choices. Re-paper the partner's own folded
 * sheet, retaining its handed geometry, UVs and front/back faces. A pattern is
 * placed in sheet coordinates on both squares, never mirrored as a bitmap. */
export function matchPair(source: BoardItem, partner: BoardItem): BoardItem | undefined {
  if (!source.foldRecipe || OPPOSITE[source.foldRecipe.design] !== partner.foldRecipe?.design || !source.paperSize || !partner.paperSize) return;
  const paper = source.snapshot.materials.find(m => m.paper?.side === 'front')?.paper;
  if (!paper) return;
  const ratio = source.paperSize.sideCm / partner.paperSize.sideCm;
  const snapshot = resizeSnapshot(partner.snapshot, ratio);
  if (!snapshot) return;
  snapshot.materials = snapshot.materials.map(m => m.paper ? { ...m, paper: { ...paper, position: { ...paper.position }, side: m.paper.side } } : m);
  // Positions and tilt belong to each piece. Resizing stays about its own
  // centre (the hand anchor for a mitten); decorative pins scale with it.
  const pin = partner.pin && { x: partner.pin.x * ratio, y: partner.pin.y * ratio };
  if (pin && Math.max(Math.abs(pin.x), Math.abs(pin.y)) > 8) return;
  return { ...partner, snapshot, paperSize: { ...source.paperSize }, ...(pin ? { pin } : {}),
    title: `${partner.title.split(' · ').slice(0, -1).join(' · ') || partner.title} · ${findPaper(paper.id).name}` };
}

/** Only fresh authored scenes get matching by default. Loading a saved board
 * never changes its papers or silently opts it into linked editing. */
export function matchScenePairs(board: BoardState) {
  for (const item of board.items) {
    if (item.pair) continue;
    const partner = pairCandidate(board, item);
    if (!partner) continue;
    const paper = (i: BoardItem) => i.snapshot.materials.find(m => m.paper?.side === 'front')?.paper;
    if (JSON.stringify(paper(item)) !== JSON.stringify(paper(partner)) || item.paperSize?.sideCm !== partner.paperSize?.sideCm) continue;
    item.pair = { id: item.id, matched: true };
    partner.pair = { ...item.pair };
  }
}
