import { PaperDoll } from '../plum-stage/paperDoll';
import { resizeSnapshot } from '../../src/board/snapshot';
import { captureUmbrella } from '../../src/board/umbrella';
import { board, PARTS, replace } from '../rain/model';
import { identify, OWNERS } from './identify';

/** Development aid, not built or linked: render the rain outfit and its
 * ownership map for a worn set, forearm angle, umbrella state and shirt size. */
interface Spec { right?: number; umbrella?: 'open' | 'closed'; shirtCm?: number; worn?: Record<string, boolean>; look?: Record<string, number> }
Object.assign(window, { rainSleeveDiagnose: {
  owners: OWNERS,
  render(spec: Spec = {}) {
    const b = board(), look = b.appearance!.figures!.one!;
    if (spec.right !== undefined) look.right = spec.right;
    Object.assign(look, spec.look ?? {});
    const items = b.items, u = items[4];
    if (spec.umbrella && spec.umbrella !== u.foldRecipe!.umbrella) {
      const paper = u.snapshot.materials.find(m => m.paper?.side === 'front')!.paper!;
      const folded = captureUmbrella(paper, u.paperSize!.sideCm, spec.umbrella);
      items[4] = replace(u, { ...u, snapshot: folded.snapshot, foldRecipe: { ...u.foldRecipe!, umbrella: spec.umbrella } }, 'refold');
    }
    const paper = new PaperDoll({ board: b, parts: PARTS, halfWidth: 4, halfHeight: 5.5 });
    if (spec.shirtCm) {
      // As the stage's size control does: uniformly scaled, its upper edge held.
      const s = items[1], ratio = spec.shirtCm / s.paperSize!.sideCm, top = paper.bounds.get('shirt')!.max.y;
      items[1] = { ...s, y: s.y + top * (1 - ratio), snapshot: resizeSnapshot(s.snapshot, ratio)!, paperSize: { sideCm: spec.shirtCm } };
    }
    paper.setItems(items);
    paper.update({ ...Object.fromEntries(PARTS.map(p => [p, true])), ...(spec.worn ?? {}) }, false);
    const picture = paper.canvas.toDataURL(), map = identify(paper, Object.fromEntries(items.map((item, i) => [item.id, PARTS[i]])));
    return { picture, map: map.toDataURL(), width: map.width, height: map.height, figure: paper.figure() };
  },
} });
