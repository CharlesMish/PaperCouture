import { PaperDoll } from '../plum-stage/paperDoll';
import { resizeSnapshot } from '../../src/board/snapshot';
import { classify, identify, OWNERS } from './identify';
import { EARLIER_SKIRT_X, historicalItems, originalBoard, originalItems } from '../plum-stage/garments';
import { FITS, fittedSkirt } from './fits';

/** Render the Plum outfit and its ownership map for a worn set and a fit
 * candidate. Development aid for the fit study's diagnostic images; it is not
 * linked from Paper studies. Doll, pose, camera and print never change. */
interface Spec { fit?: string; skirtDx?: number; skirtDy?: number; skirtCm?: number; topOver?: boolean }
const dolls = new Map<string, { paper: PaperDoll; ids: Record<string, 'top' | 'skirt' | 'capelet'> }>();
function doll(spec: Spec) {
  const key = JSON.stringify(spec); if (dolls.has(key)) return dolls.get(key)!;
  const board = originalBoard(), items = historicalItems();
  items[1] = originalItems()[1];
  if (spec.fit) items[1] = fittedSkirt(items[1], FITS.find(f => f.id === spec.fit)!, EARLIER_SKIRT_X, resizeSnapshot);
  const skirt = items[1];
  skirt.x += spec.skirtDx ?? 0; skirt.y += spec.skirtDy ?? 0;
  if (spec.skirtCm && spec.skirtCm !== skirt.paperSize!.sideCm) {
    const ratio = spec.skirtCm / skirt.paperSize!.sideCm, top = (() => { let m = -Infinity; const s = skirt.snapshot as unknown as { geometries: { position: number[] }[]; parts: { geometry?: number; matrix: number[] }[] }; for (const p of s.parts) { if (p.geometry == null) continue; const g = s.geometries[p.geometry].position, mm = p.matrix; for (let i = 0; i < g.length; i += 3) m = Math.max(m, mm[1] * g[i] + mm[5] * g[i + 1] + mm[9] * g[i + 2] + mm[13]); } return m; })();
    skirt.snapshot = resizeSnapshot(skirt.snapshot, ratio)!; skirt.paperSize = { sideCm: spec.skirtCm }; skirt.y += top * (1 - ratio);
  }
  const order = spec.topOver ? [1, 0, 2] : [0, 1, 2], parts = order.map(i => (['top', 'skirt', 'capelet'] as const)[i]);
  board.items = order.map(i => items[i]);
  const paper = new PaperDoll({ board, parts, outerLayer: 'capelet' });
  const ids = Object.fromEntries(board.items.map((item, i) => [item.id, parts[i]]));
  const made = { paper, ids }; dolls.set(key, made); return made;
}
Object.assign(window, { plumDiagnose: {
  owners: OWNERS,
  render(worn: { top: boolean; skirt: boolean; capelet: boolean }, spec: Spec = {}) {
    const { paper, ids } = doll(spec);
    paper.update(worn, false);
    const picture = paper.canvas.toDataURL(), map = identify(paper, ids), classes = classify(map);
    return { picture, map: map.toDataURL(), width: map.width, height: map.height, feet: paper.feet, classes: classes.map(c => c ?? '').join(',') };
  },
} });
