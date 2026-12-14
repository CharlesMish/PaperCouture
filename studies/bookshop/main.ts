import { findPaper } from '../../src/papers';
import { dressWithPaper } from '../atelier/papers';
import { runStageStudy, type StageScene } from '../plum-stage/study';
import type { PaperDoll } from '../plum-stage/paperDoll';
import { clamp, H, W, UNIT, type Arrangement, type Point } from '../plum-stage/units';
import { rainBottomScene } from '../rain-bottom/scene';
import { LAY_SPOTS, PARTS, arrange, opening as rainOpening, readArrangement as readRain } from '../rain-bottom/model';
import { toggleUmbrella } from '../rain/model';
import { paperSky } from './scenery';
import { installShower } from './rain';

const evening = new URLSearchParams(location.search).get('moment') === '6';
const key = evening ? 'paper-couture:evening:1' : 'paper-couture:bookshop:1';
const pavement = { x: 645, depth: 0 };
const stoop = { x: 307, depth: 0.94 };
const lamp = document.querySelector<HTMLButtonElement>('#lamplight')!;
const drizzle = document.querySelector<HTMLButtonElement>('#drizzle')!;
const outfit = document.querySelector<HTMLButtonElement>('#outfit')!;
const lights = new Map<boolean, ReturnType<typeof paperSky>>();
let night = evening;
try {
  night = (localStorage.getItem(key + ':light') ?? (evening ? 'lamplight':'drizzle')) === 'lamplight';
} catch {
  /* Default daylight. */
}
function showLight() {
  lamp.setAttribute('aria-pressed', String(night));
  drizzle.setAttribute('aria-pressed', String(!night));
}
showLight();

function backdrop() {
  let scene = lights.get(night);
  if (!scene) {
    scene = paperSky(night);
    lights.set(night, scene);
  }
  return scene;
}
const lighting = {
  value: () => (night ? 'lamplight' : 'drizzle'),
  set(value: unknown) {
    if (value !== 'lamplight' && value !== 'drizzle') return;
    night = value === 'lamplight';
    showLight();
    try {
      localStorage.setItem(key + ':light', value);
    } catch {
      /* Keep playing in memory. */
    }
  },
};

function opening() {
  const a = rainOpening();
  arrange(a, 'tucked');
  a.doll = { ...(evening ? stoop : pavement) };
  const fabrics: Record<string, string> = { over: evening ? 'atelier-vessel' : 'atelier-camellia', blouse: 'atelier-peacock', umbrella: 'atelier-persimmon' };
  a.items = a.items.map((item, i) => (fabrics[PARTS[i]] ? dressWithPaper(item, findPaper(fabrics[PARTS[i]])) : item));
  if (!evening) toggleUmbrella(a);
  return a;
}

function bounded(x: number, depth: number) {
  return { x: clamp(x, 250, 865), depth: clamp(depth, 0, 1) };
}
function readArrangement(raw: string | null) {
  const a = readRain(raw);
  if (a && raw) {
    // The original doorway limits walking to its own strip of pavement. Read
    // the validated coordinate again with the bookshop's wider walking area.
    const { x, depth } = JSON.parse(raw).doll;
    a.doll = bounded(x, depth);
  }
  return a;
}
// Without perspective, leave enough overhead room for the full-size closed
// canopy. Her boots reach the near edge of the step in the flat arrangement.
const depthTravel = (mode: Arrangement['mode']) => (mode === 'flat' ? 62 : 73);
const ground = (a: Arrangement) => 805 - a.doll.depth * depthTravel(a.mode);
function projection(a: Arrangement, paper: PaperDoll) {
  const { x, depth } = a.doll;
  const scale = a.mode === 'stage' ? 1.04 * (1 - 0.18 * depth) : 1;
  let floor = paper.figure().sole;
  for (const part of ['leftBoot', 'rightBoot']) {
    if (a.worn[part]) floor = Math.min(floor, a.items[PARTS.indexOf(part)].y + paper.bounds.get(part)!.min.y);
  }
  return { x, y: ground(a) + (floor - paper.feet) * UNIT * scale, scale };
}
function validate(a: Arrangement, paper: PaperDoll) {
  const t = projection(a, paper),
    b = paper.silhouette(),
    u = UNIT * t.scale;
  if (
    t.x + u * b.minX < 10 ||
    t.x + u * b.maxX > W - 10 ||
    t.y - u * (b.maxY - paper.feet) < 10 ||
    t.y - u * (b.minY - paper.feet) > H - 10
  )
    return 'This outfit needs more room. Move her farther back or try a smaller square.';
  for (const p of PARTS)
    if (!a.worn[p] && !hiddenLoose(a, p)) {
      const box = paper.bounds.get(p)!,
        at = a.loose[p];
      if (
        at.x + box.min.x * UNIT < 10 ||
        at.x + box.max.x * UNIT > W - 10 ||
        at.y - box.max.y * UNIT < 10 ||
        at.y - box.min.y * UNIT > H - 10
      )
        return 'This loose piece needs more room. Move it toward the middle or try a smaller square.';
    }
}
// The spare sits in the wardrobe button until you nudge it onto the street.
// Shared picking and drawing both honour the same parked location.
function hiddenLoose(a: Arrangement, part: string) {
  return part === 'under' && !a.worn.under && a.loose.under.x === LAY_SPOTS.under.x && a.loose.under.y === LAY_SPOTS.under.y;
}
let lastSpare: HTMLCanvasElement | undefined;
function displaySpare(paper: PaperDoll) {
  const loose = paper.loose.get('under')!;
  if (lastSpare === loose) return;
  lastSpare = loose;
  const thumbnail = document.createElement('canvas');
  thumbnail.width = thumbnail.height = 96;
  const box = paper.bounds.get('under')!;
  const n = 200 * Math.max(box.max.x - box.min.x, box.max.y - box.min.y);
  thumbnail.getContext('2d')!.drawImage(loose, loose.width / 2 - n / 2, loose.height / 2 - n / 2, n, n, 0, 0, 96, 96);
  outfit.style.setProperty('--spare', 'url(' + thumbnail.toDataURL() + ')');
}

function reflection(ctx: CanvasRenderingContext2D, a: Arrangement, paper: PaperDoll) {
  const t = projection(a, paper),
    u = t.scale * UNIT,
    line = ground(a);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(362, 808);
  ctx.lineTo(540, 787);
  ctx.lineTo(787, 787);
  ctx.lineTo(890, 812);
  ctx.lineTo(855, 839);
  ctx.lineTo(705, 851);
  ctx.lineTo(558, 837);
  ctx.lineTo(445, 847);
  ctx.closePath();
  ctx.clip();
  ctx.translate(0, line);
  ctx.scale(1, -0.7);
  ctx.translate(0, -line);
  ctx.globalAlpha = 0.19;
  ctx.drawImage(
    paper.canvas,
    t.x - u * paper.halfWidth,
    t.y + u * (paper.feet - paper.halfHeight),
    2 * u * paper.halfWidth,
    2 * u * paper.halfHeight,
  );
  ctx.restore();
  // The shared contact shadow tracks the card. Add a narrow shadow where
  // the outer soles touch the wet paving.
  if (a.worn.leftBoot && a.worn.rightBoot) {
    ctx.beginPath();
    ctx.ellipse(t.x + 4, line, 96 * t.scale, 6 * t.scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#192f3642';
    ctx.fill();
  }
}
function inFront(a: Arrangement) {
  return a.mode === 'stage' && a.doll.depth > 0.6;
}

const rain = rainBottomScene();
if (evening) {
  document.querySelector('aside h2')!.textContent = 'A rainy evening';
  rain.wardrobe!.board.appearance!.figures!.one!.head = 12;
  document.querySelector('h1')!.textContent = document.title = 'Back for the Cat';
  document.querySelector('.intro h1 + p')!.textContent = 'The shop is still open. The cat has kept your place.';
}
const scene: StageScene = {
  ...rain,
  hook: 'bookshopStudy',
  saveKey: key,
  photoName: evening ? 'back-for-the-cat' : 'rain-at-the-bookshop',
  opening,
  readArrangement,
  projection,
  validate,
  inspect(a, paper) {
    const t = projection(a, paper),
      feet = paper.silhouette();
    return {
      ...rain.inspect?.(a, paper),
      soleY: t.y - (feet.minY - paper.feet) * UNIT * t.scale,
      ground: ground(a),
      overhead: t.y - (feet.maxY - paper.feet) * UNIT * t.scale,
    };
  },
  lighting,
  resetLight: evening ? 'lamplight' : 'drizzle',
  hiddenLoose,
  depthTravel,
  walk: (_, next) => bounded(next.x, next.depth),
  walks: [
    { id: 'door', to: stoop, message: 'On the bookshop step. Close the umbrella to go inside.' },
    { id: 'pavement', to: pavement, message: 'Back on the wet pavement.' },
  ],
  actions: [
    {
      id: 'outfit',
      label: (a) => (a.items[0].foldRecipe?.design === 'pleats' ? 'Try the pleated skirt' : 'Try the wrap skirt'),
      apply: (a) => arrange(a, a.items[0].foldRecipe?.design === 'pleats' ? 'pleated' : 'tucked'),
    },
  ],
  draw(ctx, a, drawDoll, paper) {
    displaySpare(paper);
    const set = backdrop();
    ctx.drawImage(set.back, 0, 0);
    if (!inFront(a)) ctx.drawImage(set.front, 0, 0);
    if (a.mode === 'stage') reflection(ctx, a, paper);
    ctx.save();
    if (night) ctx.filter = 'sepia(.12) saturate(.95) brightness(1.04)';
    drawDoll();
    ctx.restore();
  },
  foreground(ctx, a) {
    if (inFront(a)) ctx.drawImage(backdrop().front, 0, 0);
  },
  occludes: (p: Point, a) => inFront(a) && backdrop().covers(p),
  dollHint: () => 'Drag her head or use the arrows to walk. Step back to pass behind the hydrangeas.',
  canvasLabel: (a, wearing) =>
    'Rain at the Bookshop in ' +
    lighting.value() +
    '. ' +
    (a.mode === 'stage' ? 'Shallow stage' : 'Flat arrangement') +
    '. She wears or holds ' +
    wearing +
    '. The spare skirt waits in the wardrobe.',
};
const stage = runStageStudy(scene);
drizzle.onclick = () => {
  lighting.set('drizzle');
  stage.redraw();
};
lamp.onclick = () => {
  lighting.set('lamplight');
  stage.redraw();
};
installShower();
// The sign is painted on the paper itself. Repaint it once the embedded
// title face is ready, even if the first view opened before the font loaded.
if (!document.fonts.check('700 45px signature')) {
  void document.fonts.load('700 45px signature').then(
    () => {
      if (lights.size) {
        lights.clear();
        stage.redraw();
      }
    },
    () => {
      /* Georgia fallback on the sign */
    },
  );
}
