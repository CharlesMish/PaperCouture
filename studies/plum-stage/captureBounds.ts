import type { BoardItem } from '../../src/board/model';
import type { Area } from './units';

/** Extent of a folded capture about its own origin, from its stored geometry. */
export function captureBounds(item: Pick<BoardItem, 'snapshot'>): Area {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  const s = item.snapshot;
  for (const part of s.parts) {
    if (part.geometry == null) continue;
    const g = s.geometries[part.geometry].position,
      m = part.matrix;
    for (let i = 0; i < g.length; i += 3) {
      const x = m[0] * g[i] + m[4] * g[i + 1] + m[8] * g[i + 2] + m[12],
        y = m[1] * g[i] + m[5] * g[i + 1] + m[9] * g[i + 2] + m[13];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  return { minX, maxX, minY, maxY };
}
