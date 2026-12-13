import type { BoardItem, BoardState } from '../../src/board/model';
import { resizeSnapshot } from '../../src/board/snapshot';
import { findPaper } from '../../src/papers';
import { dressWithPaper } from '../atelier/papers';
import { PaperDoll } from '../plum-stage/paperDoll';
import { identify, OWNERS, type Owner } from '../rain-sleeve/identify';
import { board as rainBoard } from '../rain-blouse/model';
import { board as rainSkirts } from '../rain-bottom/model';
import tracks from '../../src/scenes/first-tracks-in-front.board.json';
import plum from '../../src/scenes/the-first-plum-blossom.board.json';

function centred(scene: unknown): BoardState {
  const board = structuredClone(scene) as BoardState;
  const pose = board.appearance!.guideTransforms!.one!;
  for (const item of board.items) {
    item.x -= pose.x;
    item.y -= pose.y;
  }
  pose.x = pose.y = 0;
  return board;
}

const rain = rainBoard(),
  skirts = rainSkirts().items;
const poses = { rain, blossom: centred(plum), snow: centred(tracks) };
const garden = poses.blossom.items,
  winter = poses.snow.items;
const tops = { blouse: rain.items[5], vest: rain.items[6], camp: rain.items[1], wrap: garden[0] };
const bottoms = { plum: garden[1], rain: skirts[0], pleats: skirts[5], night: winter[1] };
const layers = { capelet: { ...garden[2], x: 0 }, coat: { ...winter[2], x: 0 } };
export const poseNames = { rain: 'One arm up', blossom: 'Arms down', snow: 'Both up' };
export const layerNames = { capelet: 'Plum capelet', coat: 'Swing coat' };
export const topNames = { blouse: 'Blouse', wrap: 'Cross-wrap', vest: 'Lapel vest', camp: 'Camp shirt' };

export type Outfit = {
  pose: keyof typeof poses;
  top: keyof typeof tops;
  skirt: keyof typeof bottoms;
  layer: keyof typeof layers;
  size: number;
  paper: string;
};
export const start: Outfit = { pose: 'rain', top: 'blouse', skirt: 'plum', layer: 'capelet', size: 21, paper: '' };
export const stockSize = (id: Outfit['top']) => tops[id].paperSize!.sideCm;
export const design = (id: Outfit['top']) => tops[id].foldRecipe!.design;
export const paperOf = (item: BoardItem) => item.snapshot.materials.find((m) => m.paper?.side === 'front')!.paper!;
export function read(raw: string): Outfit | undefined {
  try {
    const { pose, top, skirt, layer, size, paper } = JSON.parse(raw);
    if (
      !Object.hasOwn(poses, pose) ||
      !Object.hasOwn(tops, top) ||
      !Object.hasOwn(bottoms, skirt) ||
      !Object.hasOwn(layers, layer) ||
      !Number.isFinite(size) ||
      size < 14 ||
      size > 26 ||
      typeof paper !== 'string' ||
      (paper && findPaper(paper).id !== paper)
    )
      return;
    return { pose, top, skirt, layer, size, paper };
  } catch {
    return;
  }
}

// Highest point of the actual captured sheet, with the original matrix applied.
// All four tops are upright. Holding this edge matches a stage resize.
function topEdge(item: BoardItem) {
  let edge = -Infinity;
  for (const part of item.snapshot.parts) {
    const m = part.matrix,
      p = item.snapshot.geometries[part.geometry].position;
    for (let j = 0; j < p.length; j += 3)
      edge = Math.max(edge, p[j] * m[1] + p[j + 1] * m[5] + p[j + 2] * m[9] + m[13]);
  }
  return edge;
}

export function shirt(a: Outfit): BoardItem {
  const orig = tops[a.top],
    ratio = a.size / stockSize(a.top);
  const item = {
    ...orig,
    snapshot: resizeSnapshot(orig.snapshot, ratio)!,
    paperSize: { sideCm: a.size },
    y: orig.y + (1 - ratio) * topEdge(orig),
  };
  return a.paper ? dressWithPaper(item, findPaper(a.paper)) : item;
}

// Read visibility from the depth-tested paper ownership pass. The outer layer
// borrows its own colour family in that pass (the Rain umbrella is off stage).
const palette = Object.entries(OWNERS).map(([owner, hex]) => {
  const rgb = parseInt(hex.slice(1), 16);
  return { owner: owner as Owner, red: rgb >> 16, green: (rgb >> 8) & 255, blue: rgb & 255 };
});
const isTop = palette.filter((c) => c.owner.startsWith('shirt:'));
const isOuter = palette.filter((c) => c.owner.startsWith('umbrella:'));
const isArm = palette.filter((c) => c.owner === 'doll:forearm');
function matches(data: Uint8ClampedArray, i: number, colors: typeof palette) {
  const offset = i * 4;
  return (
    data[offset + 3] >= 245 &&
    colors.some(
      (c) =>
        Math.abs(data[offset] - c.red) < 12 &&
        Math.abs(data[offset + 1] - c.green) < 12 &&
        Math.abs(data[offset + 2] - c.blue) < 12,
    )
  );
}
function ownership(renderer: PaperDoll, items: BoardItem[]) {
  const canvas = identify(renderer, { [items[0].id]: 'shirt', [items[1].id]: 'skirt', [items[2].id]: 'umbrella' });
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  canvas.width = canvas.height = 0;
  return pixels;
}
function copy(src: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  canvas.getContext('2d')!.drawImage(src, 0, 0);
  return canvas;
}
function mark(image: ImageData, i: number) {
  image.data.set([234, 73, 34, 235], i * 4);
}

class Comparison {
  renderer: PaperDoll;
  arms: number[] = [];
  constructor(pose: Outfit['pose'], items: BoardItem[]) {
    const board = { ...poses[pose], items };
    this.renderer = new PaperDoll({
      board,
      parts: ['top', 'skirt', 'outer'],
      outerLayer: 'outer',
      halfWidth: 1.6,
      halfHeight: 2,
    });
    this.renderer.update({ top: false, skirt: false, outer: false });
    const card = ownership(this.renderer, items);
    for (let i = 0; i < card.length / 4; i++) if (matches(card, i, isArm)) this.arms.push(i);
  }
  // A print preview reuses the current silhouette and measurements.
  compare(items: BoardItem[], proof?: Fitting) {
    const p = this.renderer,
      { width: w, height: h } = p.canvas;
    p.setItems(items);
    p.update({ top: true, skirt: true, outer: false });
    const alone = copy(p.canvas),
      front = proof ? null : ownership(p, items);
    p.update({ top: true, skirt: true, outer: true });
    const dressed = copy(p.canvas);
    if (proof || !front) return { ...proof!, alone, dressed };
    const back = ownership(p, items);
    const arms = [0, 0],
      edges = [0, 0],
      coverage = new ImageData(w, h),
      reveals = new ImageData(w, h);
    for (const i of this.arms)
      if (matches(front, i, isTop)) {
        arms[Number(i % w >= w / 2)]++;
        mark(coverage, i);
      }
    const band = items[1].y + p.bounds.get('skirt')!.max.y;
    const hem = items[0].y + p.bounds.get('top')!.min.y;
    // Each horizontal slice across her upper body has an outside edge on
    // each side of the outer piece. Do not count paper inside its neckline.
    for (let y = 0; y < h / 2 - band * 200; y++) {
      const row = y * w;
      let left = 0,
        right = w - 1;
      while (left < w && !matches(back, row + left, isOuter)) left++;
      if (left >= w / 2) continue;
      while (right >= w / 2 && !matches(back, row + right, isOuter)) right--;
      if (right < w / 2) continue;
      for (let x = 0; x < w; x++)
        if ((x < left || x > right) && matches(back, row + x, isTop)) {
          edges[Number(x > right)]++;
          mark(reveals, row + x);
        }
    }
    const masks = [coverage, reveals].map((data) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d')!.putImageData(data, 0, 0);
      return canvas;
    });
    return { alone, dressed, masks, arms, edges, band, hem, overlap: (band - hem) * 10 };
  }
}

// Lazily retain a bounded renderer per cut-card pose. Zooming, measuring and
// downloading reuse the pair of captures without re-rendering WebGL.
const mannequins = new Map<Outfit['pose'], Comparison>();
export type Fitting = {
  alone: HTMLCanvasElement;
  dressed: HTMLCanvasElement;
  masks: HTMLCanvasElement[];
  arms: number[];
  edges: number[];
  band: number;
  hem: number;
  overlap: number;
};
export function fit(a: Outfit, proof?: Fitting): Fitting {
  const items = [shirt(a), bottoms[a.skirt], layers[a.layer]];
  let room = mannequins.get(a.pose);
  if (!room) {
    room = new Comparison(a.pose, items);
    mannequins.set(a.pose, room);
  }
  return room.compare(items, proof);
}

export function findings(a: Outfit, b: Fitting) {
  const positions = (pair: number[]) =>
    pair[0] > 5 ? (pair[1] > 5 ? 'Both sides' : 'Left side') : pair[1] > 5 ? 'Right side' : '';
  const arm = positions(b.arms),
    edge = positions(b.edges);
  const waist =
    Math.abs(b.overlap) < 0.05
      ? 'Edges meet'
      : Math.abs(b.overlap).toFixed(1) + ' cm ' + (b.overlap < 0 ? 'gap' : 'overlap');
  let note = 'Try moving the arms. The top stays put as the forearms turn at the elbows.';
  if (b.overlap < -0.05) note = 'The hem stops above this skirt. Try a larger square or a higher waistband.';
  else if (arm && a.top === 'camp' && a.pose !== 'blossom')
    note = 'The camp cuff faces down. Try the blouse to see a raised arm clear the sleeve hem.';
  else if (arm) note = 'A forearm passes behind the top. Try a smaller square and check the waist again.';
  else if (edge && b.edges[0] + b.edges[1] < 40)
    note = 'Only a hairline of the top shows. Check the arms view before changing size.';
  else if (edge && a.layer === 'capelet')
    note = 'Some of the top shows beside the capelet. Try the swing coat for more coverage.';
  else if (edge) note = 'The top peeks past the coat. Try a smaller square if you want it tucked inside.';
  else if (a.top === 'blouse')
    note = 'The short sleeves leave the forearms clear. Compare with the camp shirt at this pose.';
  return { waist, arms: arm || 'Clear', edges: edge || 'None', note };
}
