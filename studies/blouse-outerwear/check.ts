import { PaperDoll } from '../plum-stage/paperDoll';
import { resizeSnapshot } from '../../src/board/snapshot';
import type { BoardState, BoardItem } from '../../src/board/model';
import tracks from '../../src/scenes/first-tracks-in-front.board.json';
import plum from '../../src/scenes/the-first-plum-blossom.board.json';
import tops from '../rain-blouse/garments.json';

// Read-only comparison of real captures. No saved arrangement is loaded or written.
Object.assign(window, { compareOuterwear: (kind: 'coat' | 'capelet', size: number, worn: boolean) => {
  const b = structuredClone(kind === 'coat' ? tracks : plum) as unknown as BoardState;
  const pose = b.appearance!.guideTransforms!.one!;
  for (const item of b.items) { item.x -= pose.x; item.y -= pose.y; }
  pose.x = pose.y = 0;
  const blouse = structuredClone(tops.blouse) as unknown as BoardItem;
  blouse.id = 'outerwear:blouse'; blouse.tilt = 0; blouse.x = 0;
  blouse.snapshot = resizeSnapshot(blouse.snapshot, size / 21)!;
  blouse.paperSize = { sideCm: size };
  // Same neckline height as Rain, with upper edge held during the size comparison.
  blouse.y = 1 - .5565 * size / 21;
  b.items[0] = blouse; b.items[2].x = 0;
  if (kind === 'coat') b.items = b.items.slice(0, 5);
  const parts = kind === 'coat' ? ['blouse', 'skirt', 'coat', 'leftBoot', 'rightBoot'] : ['blouse', 'skirt', 'capelet'];
  const paper = new PaperDoll({ board: b, parts, outerLayer: kind });
  paper.update(Object.fromEntries(parts.map(p => [p, p !== kind || worn])));
  const image = paper.canvas.toDataURL();
  // Reuse a single live comparison per page; callers reload between specimens.
  return { image, bounds: paper.silhouette(), size, kind, worn };
} });
