import { appLink } from '../../src/app/links';
import { captureFolded } from '../../src/board/captureFolded';
import { parseBoard, type BoardItem, type BoardState } from '../../src/board/model';
import { buildGarment } from '../../src/fold/garments';
import { recommendedSquareCm } from '../../src/fold/paperSize';
import { findPaper, PAPERS } from '../../src/papers';
import { dressWithPaper, registerAtelierPapers } from '../atelier/papers';
import { runStageStudy, type StageAction } from '../plum-stage/study';
import { clamp, clampLoose, UNIT, W, H, type Arrangement, type DollPlace, type Point } from '../plum-stage/units';
import { captureBounds } from '../plum-stage/captureBounds';
import { MOON_LOOKS } from './papers';
import { backdrop, foreground, covers } from './scenery';
import { drawStand, drawClips, clipAt } from './stand';
import { fireflies } from './twilight';

registerAtelierPapers();
const parts = ['chima', 'jeogori'] as const;
type Part = (typeof parts)[number];
type Look = (typeof MOON_LOOKS)[number];
const ink = (look: Look, p: Part) => (p === 'chima' ? look.skirt : look.jacket);
const first = MOON_LOOKS[0];

function garment(design: Part): BoardItem {
  const construction = buildGarment(design);
  const sideCm = recommendedSquareCm(design);
  const id = ink(first, design);
  const snapshot = captureFolded(construction, { id, side: 'front', turns: 0, position: { x: 0, y: 0 } }, sideCm);
  const bounds = captureBounds({ snapshot });
  // Foot and neck, measured on the same unscaled cut card as the workshop.
  const y = design === 'chima' ? -1.52 - bounds.minY : 1.02 - bounds.maxY;
  return {
    id: 'moon-' + design,
    title: construction.name + ' · ' + findPaper(id).name,
    snapshot,
    paperSize: { sideCm },
    foldRecipe: { design },
    x: 0,
    y,
    tilt: 0,
  };
}
const board: BoardState = {
  version: 1,
  background: 'Linen',
  selected: null,
  items: parts.map(garment),
  appearance: {
    surface: 'natural',
    pins: 'none',
    guide: 'one',
    lighting: 'soft',
    guideInPhoto: true,
    guideStyle: 'paper',
    guideTransforms: { one: { x: 0, y: 0, scale: 1 } },
    figures: { one: { hair: 'bun', head: -5, left: 22, right: 22 } },
  },
};
const looseArea = { minX: 42, maxX: 1158, minY: 66, maxY: 844 };
const walk = (to: DollPlace) => ({ x: clamp(to.x, 248, 812), depth: clamp(to.depth, 0, 1) });
const spot = (p: Part, item: BoardItem) => ({
  x: 1010,
  y: (p === 'jeogori' ? 300 : 428) + UNIT * captureBounds(item).maxY,
});
function spots(items: BoardItem[]) {
  return { chima: spot('chima', items[0]), jeogori: spot('jeogori', items[1]) };
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
function hanging(a: Arrangement) {
  const at = spots(a.items);
  return {
    chima: !a.worn.chima && distance(a.loose.chima, at.chima) < 1,
    jeogori: !a.worn.jeogori && distance(a.loose.jeogori, at.jeogori) < 1,
  };
}
const opening = (): Arrangement => ({
  version: 2,
  items: structuredClone(board.items),
  mode: 'stage',
  doll: { x: 601, depth: 0 },
  worn: { chima: true, jeogori: true },
  loose: spots(board.items),
});
function readArrangement(raw: string | null): Arrangement | undefined {
  if (!raw) return;
  try {
    const a = JSON.parse(raw);
    if (
      a?.version !== 2 ||
      !['flat', 'stage'].includes(a.mode) ||
      !Number.isFinite(a.doll?.x) ||
      !Number.isFinite(a.doll?.depth)
    )
      return;
    for (const p of parts)
      if (typeof a.worn?.[p] !== 'boolean' || !Number.isFinite(a.loose?.[p]?.x) || !Number.isFinite(a.loose[p].y))
        return;
    const items = parseBoard(
      JSON.stringify({ ...board, items: a.items }),
      PAPERS.map((p) => p.id),
    ).items;
    if (
      items.length !== parts.length ||
      items.some(
        (item, i) => item.id !== board.items[i].id || item.foldRecipe?.design !== parts[i] || !item.paperSize,
      )
    )
      return;
    return {
      version: 2,
      items,
      mode: a.mode,
      doll: walk(a.doll),
      worn: { chima: a.worn.chima, jeogori: a.worn.jeogori },
      loose: { chima: clampLoose(a.loose.chima, looseArea), jeogori: clampLoose(a.loose.jeogori, looseArea) },
    };
  } catch {
    return;
  }
}
function layer(draw: (g: CanvasRenderingContext2D) => void, width = W, height = H) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  draw(c.getContext('2d')!);
  return c;
}
const sky = layer(backdrop),
  flowers = layer(foreground);
function swatch(look: Look) {
  return layer(
    (g) => {
      for (const [i, id] of [look.jacket, look.skirt].entries()) {
        g.save();
        if (i) {
          g.beginPath();
          g.moveTo(69, 0);
          g.lineTo(118, 0);
          g.lineTo(118, 64);
          g.lineTo(48, 64);
          g.closePath();
          g.clip();
        }
        g.translate(i ? 25 : -14, -12);
        findPaper(id).drawFront(g, 110);
        g.restore();
      }
    },
    118,
    64,
  ).toDataURL();
}
const scopes = document.querySelectorAll<HTMLButtonElement>('[data-change]');
let scope = 'pair';
const swatches = MOON_LOOKS.map((look, i) => {
  const b = document.getElementById('silk' + i)!;
  b.style.backgroundImage = 'url(' + swatch(look) + ')';
  return b;
});
const included = (p: Part) => scope === 'pair' || p === scope;
function syncSwatches(a: Arrangement) {
  const ids = a.items.map((item) => item.snapshot.materials.find((m) => m.paper?.side === 'front')?.paper?.id);
  swatches.forEach((b, i) =>
    b.setAttribute(
      'aria-pressed',
      String(parts.every((p, k) => !included(p) || ink(MOON_LOOKS[i], p) === ids[k])),
    ),
  );
}
const silks: StageAction[] = MOON_LOOKS.map((look, i) => ({
  id: 'silk' + i,
  label: () => look.name,
  apply(a) {
    a.items = a.items.map((item, k) =>
      included(parts[k]) ? dressWithPaper(item, findPaper(ink(look, parts[k]))) : item,
    );
    return look.name + ' · ' + (scope === 'pair' ? 'both pieces' : scope === 'jeogori' ? 'jacket' : 'skirt') + '.';
  },
}));
const laySpots = spots(board.items);
let changed: { old: BoardItem; next: BoardItem } | undefined;
const stage = runStageStudy({
  hook: 'moonGarden',
  saveKey: 'paper-couture:moon-garden:1',
  photoName: 'moon-garden',
  wardrobe: { board, parts },
  labels: { chima: 'Chima skirt', jeogori: 'Jeogori jacket' },
  workshopPath: 'index.html?design=chima&paper=' + first.skirt,
  opening,
  readArrangement,
  looseArea,
  laySpots,
  actions: [
    ...silks,
    {
      id: 'hang-set',
      label: (a) => (a.worn.chima || a.worn.jeogori ? 'Hang the outfit' : 'Wear the outfit'),
      apply(a) {
        const wear = !a.worn.chima && !a.worn.jeogori;
        a.worn.chima = a.worn.jeogori = wear;
        a.loose = spots(a.items);
        return wear ? 'She wears the jacket and skirt.' : 'Both pieces hang on the wooden stand.';
      },
    },
  ],
  replacement(old, next) {
    changed = { old, next };
    return next;
  },
  settle(a, _paper, dropped) {
    const edit = changed;
    changed = undefined;
    for (const [i, p] of parts.entries()) {
      if (a.worn[p]) continue;
      const pos = a.loose[p],
        at = spot(p, a.items[i]);
      if (edit?.next === a.items[i]) {
        if (distance(pos, spot(p, edit.old)) < 1) a.loose[p] = at;
      } else if (distance(pos, laySpots[p]) < 1 || (dropped === p && distance(pos, at) < 54)) a.loose[p] = at;
    }
    return undefined;
  },
  walk: (_, to) => walk(to),
  depthTravel: () => 95,
  walks: [
    { id: 'lantern', to: { x: 443, depth: 0.18 }, message: 'In the light of the lantern.' },
    { id: 'moon', to: { x: 677, depth: 1 }, message: 'At the far edge of the terrace.' },
  ],
  projection(a, paper) {
    const depth = a.mode === 'stage' ? a.doll.depth : 0,
      scale = 1 - 0.1 * depth;
    return { x: a.doll.x, y: 785 - 70 * depth + (paper.figure().sole - paper.feet) * UNIT * scale, scale };
  },
  draw(g, a, drawDoll) {
    syncSwatches(a);
    g.drawImage(sky, 0, 0);
    drawStand(g, hanging(a));
    if (a.mode === 'flat') g.drawImage(flowers, 0, 0);
    else {
      // A short cast shadow across the planks, away from the lantern at left.
      g.save();
      g.translate(a.doll.x, 785 - 70 * a.doll.depth);
      g.scale(1 - 0.1 * a.doll.depth, 1 - 0.1 * a.doll.depth);
      g.fillStyle = '#4930452b';
      g.beginPath();
      g.moveTo(-66, -1);
      g.lineTo(40, -4);
      g.lineTo(162, 16);
      g.lineTo(113, 26);
      g.lineTo(45, 24);
      g.closePath();
      g.fill();
      g.restore();
    }
    drawDoll();
  },
  foreground(g, a) {
    drawClips(g, hanging(a));
    if (a.mode === 'stage') g.drawImage(flowers, 0, 0);
  },
  occludes: ({ x, y }, a) => (a.mode === 'stage' && covers(x, y)) || clipAt(x, y, hanging(a)),
  canvasLabel: (a, wearing) =>
    'Moon Garden. A lantern glows on the terrace. ' +
    wearing +
    (Object.values(hanging(a)).some(Boolean) ? ' Folded clothes hang on the stand.' : ''),
  dollHint: (a) =>
    a.mode === 'stage'
      ? 'Walk across the terrace or drag up to step toward the pond.'
      : 'In the flat arrangement the paper stays the same size.',
  inspect: (a) => ({ hanging: hanging(a) }),
});
for (const b of scopes)
  b.onclick = () => {
    scope = b.dataset.change!;
    for (const other of scopes) other.setAttribute('aria-pressed', String(other === b));
    stage.redraw();
  };
(document.getElementById('fold-jacket') as HTMLAnchorElement).href = appLink(
  'index.html?design=jeogori&paper=' + first.jacket,
  '../../',
);
fireflies();
