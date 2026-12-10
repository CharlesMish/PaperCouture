import { PaperDoll } from '../plum-stage/paperDoll';
import { classify, identify, OWNERS } from '../plum-fit/identify';
import { historicalItems, originalBoard, originalItems } from '../plum-stage/garments';
import { resizeSnapshot } from '../../src/board/snapshot';
import { withShoulder } from './shoulders';

/** Render the shipped Plum outfit (fit A skirt) and its ownership map for a
 * worn set, with the top optionally moved, resized or given the deeper
 * shoulder fold, and the capelet optionally resized. Development aid for the shoulder
 * study's diagnostic images; not built or linked. Doll, pose, camera, prints,
 * skirt and capelet fit never change. */
interface Spec { topDx?: number; topDy?: number; capeletCm?: number; topCm?: number; deeper?: boolean }
const dolls = new Map<string, { paper: PaperDoll; ids: Record<string, 'top' | 'skirt' | 'capelet'> }>();
function doll(spec: Spec) {
  const key = JSON.stringify(spec); if (dolls.has(key)) return dolls.get(key)!;
  const board = originalBoard(), items = originalItems().map((item, i) => i === 0 ? historicalItems()[0] : item), parts = ['top', 'skirt', 'capelet'] as const;
  items[0] = { ...items[0], x: items[0].x + (spec.topDx ?? 0), y: items[0].y + (spec.topDy ?? 0) };
  if (spec.deeper) items[0] = withShoulder(items[0], 1, historicalItems()[0].snapshot)!;
  for (const [i, cm] of [[0, spec.topCm], [2, spec.capeletCm]] as const) if (cm && cm !== items[i].paperSize!.sideCm) {
    // As the size controls do: the same folds, uniformly scaled with their print.
    items[i] = { ...items[i], snapshot: resizeSnapshot(items[i].snapshot, cm / items[i].paperSize!.sideCm)!, paperSize: { sideCm: cm } };
  }
  board.items = items;
  const paper = new PaperDoll({ board, parts, outerLayer: 'capelet' });
  const made = { paper, ids: Object.fromEntries(items.map((item, i) => [item.id, parts[i]])) }; dolls.set(key, made); return made;
}
Object.assign(window, { plumShoulderDiagnose: {
  owners: OWNERS,
  render(worn: { top: boolean; skirt: boolean; capelet: boolean }, spec: Spec = {}) {
    const { paper, ids } = doll(spec);
    paper.update(worn, false);
    const picture = paper.canvas.toDataURL(), map = identify(paper, ids), classes = classify(map);
    return { picture, map: map.toDataURL(), width: map.width, height: map.height, classes: classes.map(c => c ?? '').join(',') };
  },
} });
