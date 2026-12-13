import type { BoardItem } from '../../src/board/model';
import { PAPERS, type PaperDesign } from '../../src/papers';
import { MOON_PAPERS } from '../moon-garden/papers';
import { art } from './prints';

const palette = [
  ['camellia', 'Camellia walk', 'floral', '#143f49', 0.387],
  ['showers', 'April showers', 'rain', '#335e70', 0.35],
  ['ribbon', 'Ribbon stripe', 'ribbon', '#873447', 0.32],
  ['vessel', 'Little arrangement', 'vessel', '#143f49', 0.218],
  ['peacock', 'Peacock', 'peacock', '#f0d8a4', 0.43],
  ['persimmon', 'Persimmon', 'rust', '#f4e5be', 0.64],
] as const;
const tiles = new Map<string, HTMLCanvasElement>();
function tile(key: string) {
  if (!tiles.has(key)) tiles.set(key, art(key));
  return tiles.get(key)!;
}
const ground = '#fff2d7';
function placement(key: string) {
  return key === 'vessel' ? { x: 0.841, y: 0.214, turn: -45 } : { x: 0.5, y: 0.5, turn: 0 };
}

export const atelierImages = () =>
  palette.map(([id, name, key, reverse, scale]) => ({
    id: 'atelier-' + id,
    name,
    canvas: tile(key),
    single: key === 'vessel',
    scale,
    reverse,
    ground,
    ...placement(key),
  }));

/** Saved openings use permanent IDs. Players may take their own impression
 * of a swatch, with a different repeat, placement or backing. */
export const atelierSamples = palette.map(([slug, name, key, reverse, scale]): PaperDesign => {
  const front = (ctx: CanvasRenderingContext2D, n: number) => {
    const { x, y, turn } = placement(key),
      w = n * scale,
      image = tile(key);
    ctx.save();
    ctx.translate(x * n, y * n);
    ctx.rotate((turn * Math.PI) / 180);
    if (key === 'vessel') ctx.drawImage(image, -w / 2, -w / 2, w, w);
    else {
      const repeat = ctx.createPattern(image, 'repeat')!;
      repeat.setTransform(new DOMMatrix().translate(-w / 2, -w / 2).scale(w / image.width));
      ctx.fillStyle = repeat;
      ctx.fillRect(-2 * n, -2 * n, 4 * n, 4 * n);
    }
    ctx.restore();
  };
  return {
    id: 'atelier-' + slug,
    name,
    note: 'Bookshop collection',
    reverse,
    hidden: true,
    placement: { kind: 'slide', limit: 0.5, frontGround: ground, backGround: reverse, front },
    drawFront(ctx, n) {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, n, n);
      front(ctx, n);
    },
    drawBack(ctx, n) {
      ctx.fillStyle = reverse;
      ctx.fillRect(0, 0, n, n);
    },
  };
});
export function registerAtelierPapers() {
  for (const sample of [...atelierSamples,...MOON_PAPERS]) if (!PAPERS.some((p) => p.id === sample.id)) PAPERS.push(sample);
}

/** The same hand, hinge, material coordinates and stacking order. The
 * umbrella's second sheet is its handle, even if it has the same ink. */
export function dressWithPaper(item: BoardItem, design: PaperDesign): BoardItem {
  let fronts = 0;
  const materials = item.snapshot.materials.map((m) => {
    if (!m.paper) return m;
    if (m.paper.side === 'front') fronts++;
    if (item.foldRecipe?.design === 'umbrella' && fronts > 1) return m;
    return { ...m, paper: { id: design.id, side: m.paper.side, turns: 0, position: { x: 0, y: 0 } } };
  });
  const title = item.title.split(' · ')[0] + ' · ' + design.name;
  return { ...item, title: title.slice(0, 180), snapshot: { ...item.snapshot, materials } };
}
