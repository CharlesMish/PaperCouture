import * as THREE from 'three';
import { APRON_WAVE_STARTS } from '../papers/startingPoints';
import { paperCanvas } from '../render/textures';
import { applySheetOrientation } from '../render/sheetOrientation';
import { borderPrint } from '../papers/borderPrint';
import type { SceneryKind } from './model';

/**
 * Scenery is cut card pinned behind the dolls: a crate, a stall, a string of
 * flags. A snowdrift instead stands in front of them (`FRONT_SCENERY`). Nothing here is folded. Each piece is built about its own middle in
 * board units and lies flat; later layers of one piece sit a hair above earlier
 * ones so they cover cleanly.
 */
type Point = [number, number];
export interface SceneryShape { minX: number; maxX: number; minY: number; maxY: number; pin: Point }

export const SCENERY_NAMES: Record<SceneryKind, string> = { crate: 'Crate', stall: 'Stall', bunting: 'Bunting', fish: 'Fish', ticket: 'Recital ticket', twig: 'Bare twig', snowbank: 'Snow with bootprints', puddle: 'Newspaper puddle', snowfield: 'Snowfield with bootprints', 'bare-tree': 'Bare tree', 'young-tree': 'Young tree', drift: 'Snowdrift, in front', pavement: 'Wet pavement', planter: 'Planter, in front', doorway: 'Shop doorway', paving: 'Paving', flagstones: 'Two flagstones', 'lemon-tray': 'Lemon tray, in front', 'garden-ground': 'Mossy ground with a stone', 'grass-edge': 'Grass edge, in front', 'proof-line': 'Drying line', 'upper-proof': `Proof · ${APRON_WAVE_STARTS.bib.name}`, 'lower-proof': `Proof · ${APRON_WAVE_STARTS.lower.name}` };

/**
 * A small ticket, torn down its right edge and pinned a little askew. Its outline
 * is drawn level here and turned when built, so its words stay square to the card.
 */
export const TICKET_WORDS = ['Evening recital', 'Admit one'] as const;
/**
 * What a piece says, for anyone who cannot read it off the board: the picker's
 * description and the board's own. Made from the words that are drawn, so the two
 * cannot drift apart.
 */
export const SCENERY_WORDS: Partial<Record<SceneryKind, string>> = { ticket: TICKET_WORDS.map(words => `${words}.`).join(' ') };
const TICKET_TILT = -5 * Math.PI / 180, TICKET_WIDTH = .86, TICKET_HEIGHT = .4;
const TICKET: readonly Point[] = [[-.43, -.2], [.415, -.2], [.39, -.17], [.42, -.13], [.38, -.08], [.43, -.03], [.39, .02], [.425, .06], [.385, .11], [.43, .15], [.4, .2], [-.43, .2]];
const turned = ([x, y]: Point, angle: number): Point => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
function ticketExtent(): SceneryShape {
  // The pin goes through the blank stub beside the tear, clear of the words.
  const points = TICKET.map(point => turned(point, TICKET_TILT));
  return { minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])), minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])), pin: turned([.325, .03], TICKET_TILT) };
}

/**
 * One bare twig cut from brown card: a stem and five shoots, each a strip that
 * narrows to its tip. No buds and no blossom; whatever flowers stands beside it.
 */
const TWIG: readonly { along: readonly Point[]; from: number; to: number }[] = [
  { along: [[-.05, -1.35], [-.02, -.7], [.06, -.1], [.02, .5], [.12, 1], [.1, 1.35]], from: .075, to: .018 },
  { along: [[-.02, -.7], [-.25, -.35], [-.38, -.05], [-.45, .2]], from: .042, to: .012 },
  { along: [[-.25, -.35], [-.43, -.42]], from: .02, to: .008 },
  { along: [[.06, -.1], [.3, .25], [.5, .42], [.55, .62]], from: .038, to: .012 },
  { along: [[.02, .5], [-.15, .75], [-.22, 1]], from: .028, to: .01 },
  { along: [[.12, 1], [.3, 1.15]], from: .02, to: .008 },
];
/** A strip along a path, as wide as `from` at its start and `to` at its tip. */
function limb({ along, from, to }: typeof TWIG[number]): Point[] {
  const left: Point[] = [], right: Point[] = [];
  along.forEach(([x, y], i) => {
    const [ax, ay] = along[Math.max(0, i - 1)], [bx, by] = along[Math.min(along.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay), half = (from + (to - from) * i / (along.length - 1)) / 2, nx = -(by - ay) / length * half, ny = (bx - ax) / length * half;
    left.push([x + nx, y + ny]); right.push([x - nx, y - ny]);
  });
  return [...left, ...right.reverse()];
}
function twigExtent(): SceneryShape {
  const points = TWIG.flatMap(limb);
  return { minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])), minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])), pin: [.04, .2] };
}
function extent(points: readonly Point[], pin: Point): SceneryShape {
  return { minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])), minY: Math.min(...points.map(p => p[1])), maxY: Math.max(...points.map(p => p[1])), pin };
}

/**
 * A bare winter tree cut from dark card, taller than a doll so she can stand under
 * it: a trunk that narrows as it climbs and a few forked limbs. Its foot is meant
 * to go behind snow, so the cut there is square.
 */
const TREE: readonly { along: readonly Point[]; from: number; to: number }[] = [
  { along: [[.02, -1.95], [0, -1.3], [-.03, -.7], [0, -.15], [-.04, .4], [-.02, .95], [.03, 1.45], [0, 1.92]], from: .2, to: .025 },
  { along: [[-.03, -.55], [-.28, -.32], [-.5, -.15], [-.72, -.08]], from: .06, to: .012 },
  { along: [[0, -.15], [.3, .12], [.55, .38], [.84, .55]], from: .07, to: .013 },
  { along: [[.55, .38], [.63, .7], [.6, .95]], from: .03, to: .01 },
  { along: [[.3, .12], [.47, .06]], from: .022, to: .008 },
  { along: [[-.04, .4], [-.3, .66], [-.5, .98], [-.62, 1.25]], from: .055, to: .012 },
  { along: [[-.3, .66], [-.6, .74]], from: .024, to: .008 },
  { along: [[-.5, .98], [-.74, 1.06]], from: .02, to: .007 },
  { along: [[-.02, .95], [.24, 1.18], [.42, 1.5], [.5, 1.72]], from: .045, to: .01 },
  { along: [[.24, 1.18], [.5, 1.16]], from: .018, to: .007 },
  { along: [[.03, 1.45], [-.2, 1.66], [-.3, 1.85]], from: .028, to: .008 },
];
/** A young tree of the same kind, smaller and cut from paler card, as though further off. */
const YOUNG_TREE: readonly { along: readonly Point[]; from: number; to: number }[] = [
  { along: [[0, -.86], [.02, -.4], [-.02, .1], [.01, .55], [-.02, .86]], from: .085, to: .014 },
  { along: [[.02, -.36], [.2, -.12], [.35, .06]], from: .036, to: .01 },
  { along: [[0, -.16], [-.2, -.02], [-.33, .04]], from: .03, to: .01 },
  { along: [[-.02, .12], [-.22, .34], [-.3, .52]], from: .03, to: .01 },
  { along: [[.01, .56], [.18, .7], [.26, .82]], from: .022, to: .008 },
];

/** A soft edge through these points, sampled the way its card will be cut, so a stated extent is exact. */
function soft(points: readonly Point[]): Point[] {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return curve.getPoints((points.length - 1) * 8).map(p => [+p.x.toFixed(4), +p.y.toFixed(4)] as Point);
}
/**
 * Snow cut from felt paper, the ground she stands on. The top edge is soft and
 * rises gently to the right, where a tree can stand in it; the front edge is cut
 * in short straight strokes, and both ends taper into the board.
 */
const SNOWFIELD: readonly Point[] = [
  ...soft([[-1.71, -.2], [-1.46, -.02], [-1.0, .14], [-.45, .2], [.1, .25], [.62, .34], [1.06, .45], [1.42, .46], [1.63, .3], [1.71, .04]]),
  [1.66, -.13], [1.3, -.3], [.82, -.4], [.3, -.47], [-.25, -.5], [-.8, -.46], [-1.25, -.4], [-1.56, -.31]];
/** Bootprints across the snowfield, each a sole and a heel, leading off to the right. */
const SNOWFIELD_PRINTS: readonly [number, number, number][] = [[.24, -.02, -.18], [.62, .18, .03], [1.0, -.02, -.27], [1.34, .16, -.07]];
/**
 * A low bank of snow to stand in front of everything else: a back mound in a
 * shaded blue-white and a smaller, whiter one before it, both tapering at the ends.
 */
const DRIFT: readonly Point[] = [...soft([[-1.0, -.2], [-.8, -.02], [-.46, .12], [-.08, .1], [.3, .17], [.66, .1], [.92, -.06], [1.0, -.2]]), [.5, -.26], [-.3, -.27]];
const DRIFT_FRONT: readonly Point[] = [...soft([[-.86, -.23], [-.6, -.07], [-.22, .0], [.16, -.04], [.44, -.15], [.56, -.24]]), [-.1, -.27]];

/** A blob cut with a slightly uneven edge: an ellipse whose radius wanders a little, the same every time. */
function blob(cx: number, cy: number, rx: number, ry: number, seed: number, points = 14): Point[] {
  const random = seeded(seed);
  return Array.from({ length: points }, (_, i) => { const a = i / points * Math.PI * 2, r = .72 + random() * .5; return [+(cx + Math.cos(a) * rx * r).toFixed(4), +(cy + Math.sin(a) * ry * r).toFixed(4)] as Point; });
}

/** A strip of wet paper pavement, cut by hand along both long edges. */
const PAVEMENT: readonly Point[] = [[-1.72, .4], [-1.0, .44], [-.2, .42], [.6, .45], [1.3, .42], [1.72, .44], [1.69, -.47], [.9, -.5], [0, -.48], [-.9, -.5], [-1.7, -.46]];
/** A low stone planter with three clipped shrubs, to stand in front of everything at a doorway. */
const PLANTER: readonly Point[] = [[-.6, -.22], [.6, -.22], [.62, .02], [-.62, .02]];
const PLANTER_RIM: readonly Point[] = [[-.65, .0], [.65, .0], [.65, .06], [-.65, .06]];
const SHRUBS: readonly (readonly Point[])[] = [blob(-.32, .17, .24, .15, 11, 22), blob(.3, .16, .25, .14, 12, 22), blob(-.01, .23, .26, .17, 13, 22)];
/** Paving: three rows of flagstones, each cut separately so the board shows between them. */
const PAVING: readonly (readonly Point[])[] = (() => {
  const random = seeded(5), widths = [.62, .5, .7, .56, .66, .48, .58], slabs: Point[][] = [];
  const rows: [number, number, number, number][] = [[.2, .48, -1.58, 1.6], [-.12, .16, -1.72, 1.72], [-.46, -.16, -1.64, 1.66]];
  rows.forEach(([y0, y1, from, to], row) => {
    let x = from, k = row * 2;
    while (x < to - .2) {
      const w = Math.min(widths[k++ % widths.length], to - x), j = () => (random() - .5) * .03;
      slabs.push([[x + j(), y0 + j()], [x + w + j(), y0 + j()], [x + w + j(), y1 + j()], [x + j(), y1 + j()]].map(([a, b]) => [+a.toFixed(4), +b.toFixed(4)] as Point));
      x += w + .04;
    }
  });
  return slabs;
})();
/** An ellipse as the points its card is cut along, turned by `angle`. */
function oval(cx: number, cy: number, rx: number, ry: number, angle: number, points = 28): Point[] {
  return Array.from({ length: points }, (_, i) => { const a = i / points * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return [+(cx + x * Math.cos(angle) - y * Math.sin(angle)).toFixed(4), +(cy + x * Math.sin(angle) + y * Math.cos(angle)).toFixed(4)] as Point; });
}
/** Two loose flagstones, cut like the paving, to carry it on under a post or a step. */
const FLAGSTONES: readonly (readonly Point[])[] = [[[-.38, -.13], [-.01, -.14], [0, .13], [-.37, .14]], [[.03, -.12], [.37, -.13], [.38, .14], [.04, .13]]];
/** Lemons heaped in the tray, and two leaves. */
const LEMONS: readonly (readonly Point[])[] = [[-.31, .12, .11, .08, .2], [-.1, .15, .11, .08, -.3], [.13, .13, .11, .08, .1], [.33, .11, .1, .075, -.2], [.02, .24, .1, .075, .4]].map(([x, y, rx, ry, a]) => oval(x, y, rx, ry, a));
const LEAVES: readonly (readonly Point[])[] = [oval(-.18, .27, .06, .022, .5), oval(.2, .25, .06, .022, -.4)];
const TRAY_LINING: readonly Point[] = [[-.5, .02], [.5, .02], [.52, .1], [-.52, .1]];
const TRAY: readonly Point[] = [[-.55, .06], [.55, .06], [.5, -.25], [-.5, -.25]];
/** A small patch of pale earth for a garden, with moss in a few places and one stone. */
const GARDEN: readonly Point[] = [...soft([[-1.5, -.05], [-1.2, .2], [-.6, .3], [0, .34], [.6, .28], [1.15, .18], [1.5, -.02]]), [1.38, -.25], [.8, -.38], [0, -.42], [-.8, -.38], [-1.36, -.26]];
const MOSS: readonly (readonly Point[])[] = [blob(-1.12, .08, .22, .07, 1, 20), blob(.98, -.04, .25, .08, 2, 20), blob(-.22, -.28, .15, .05, 3, 18)];
const STONE_OUTLINE: readonly Point[] = [[-.74, -.24], [-.71, -.15], [-.62, -.1], [-.5, -.1], [-.4, -.14], [-.37, -.22], [-.42, -.26], [-.7, -.27]];
const STONE_TOP: readonly Point[] = [[-.71, -.155], [-.62, -.11], [-.5, -.11], [-.41, -.145], [-.5, -.15], [-.63, -.16]];
/** A low bank of moss with pale grass standing up from it, to stand in front of everything. */
const GRASS_BANK: readonly Point[] = [[-1.0, -.22], [1.0, -.22], [.96, -.1], [.5, -.06], [0, -.09], [-.5, -.05], [-.96, -.1]];
const GRASS: readonly (readonly Point[])[] = (() => {
  const random = seeded(9), blades: Point[][] = [];
  for (let i = 0; i < 28; i++) {
    const x = -.92 + i * .068 + (random() - .5) * .03, height = .1 + random() * .14, lean = (random() - .5) * .1, half = .011 + random() * .006;
    blades.push([[x - half, -.14], [x + half, -.14], [x + lean, -.14 + height]].map(([a, b]) => [+a.toFixed(4), +b.toFixed(4)] as Point));
  }
  return blades;
})();

/** Pieces that stand in front of the dolls and their clothes rather than behind them. One is picked up before anything it covers. */
export const FRONT_SCENERY: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['drift', 'planter', 'lemon-tray', 'grass-edge']);

/** A small seeded generator, so a felt sheet has the same fibres every time it is pinned. */
function seeded(seed: number) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/**
 * How the face of a sheet of paper is drawn: its colour, faint clouding, short
 * fibres lying every which way, and anything printed on it afterwards (paving
 * joints, a wet sheen, moss), drawn in board units. Seeded, so a piece looks the
 * same every time it is pinned.
 */
interface PaperStyle {
  base: string;
  /** Clouding, as "r,g,b" and strength: a shaded and a light colour. */
  shade: [string, number]; light: [string, number];
  /** One fibre per this many square pixels; the share that are dark; colours as "r,g,b" with [least, spread] alpha. */
  fibres: { every: number; darkShare: number; dark: string; darkAlpha: [number, number]; pale: string; paleAlpha: [number, number] };
  mark?: (ctx: CanvasRenderingContext2D, unit: number, random: () => number, width: number, height: number) => void;
}
/** Felt paper: pale, with fibres. Kept quiet so the clothes standing on it stay the crispest thing on the board. */
const felt = (base: string): PaperStyle => ({ base, shade: ['128,146,160', .07], light: ['255,255,255', .2],
  fibres: { every: 42, darkShare: .42, dark: '112,132,146', darkAlpha: [.06, .08], pale: '255,255,255', paleAlpha: [.3, .35] } });
/** Plain card with a little grain: stone, planters, paving. */
const STONE = (base: string): PaperStyle => ({ base, shade: ['70,74,72', .06], light: ['255,255,255', .1],
  fibres: { every: 70, darkShare: .5, dark: '80,84,82', darkAlpha: [.05, .06], pale: '255,255,255', paleAlpha: [.12, .15] } });
/** Muted pavement paper, printed with slab joints and a few wet streaks. */
const WET_PAVEMENT: PaperStyle = { ...STONE('#a3a9a6'), mark(ctx, unit, random, width, height) {
  ctx.strokeStyle = 'rgba(70,78,76,.42)'; ctx.lineWidth = 2;
  for (let row = 0, y = .2 * unit; y < height; row++, y += .34 * unit) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y + (random() - .5) * 4); ctx.stroke();
    for (let x = (row % 2 ? .3 : .05) * unit; x < width; x += (.58 + random() * .2) * unit) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (random() - .5) * 3, y - .34 * unit); ctx.stroke(); }
  }
  for (let i = 0; i < width * height / 60000; i++) {
    const x = random() * width, y = random() * height, long = (.3 + random() * .6) * unit, tall = (.02 + random() * .03) * unit;
    const wet = ctx.createRadialGradient(x, y, 0, x, y, long / 2); wet.addColorStop(0, 'rgba(236,242,242,.2)'); wet.addColorStop(1, 'rgba(236,242,242,0)');
    ctx.save(); ctx.translate(x, y); ctx.scale(1, tall / long); ctx.translate(-x, -y); ctx.fillStyle = wet; ctx.fillRect(x - long / 2, y - long / 2, long, long); ctx.restore();
  }
} };
/** Brown kraft card with faint corrugation showing through. */
const KRAFT: PaperStyle = { base: '#b38a5e', shade: ['90,60,30', .08], light: ['255,240,220', .1],
  fibres: { every: 60, darkShare: .55, dark: '90,60,30', darkAlpha: [.08, .08], pale: '255,240,220', paleAlpha: [.1, .12] },
  mark(ctx, unit, _random, width, height) { ctx.fillStyle = 'rgba(80,52,26,.07)'; for (let x = 0; x < width; x += .035 * unit) ctx.fillRect(x, 0, .012 * unit, height); } };
/** Newspaper: pale, with columns of small grey type. */
const NEWSPRINT: PaperStyle = { ...STONE('#d8d3c4'), mark(ctx, unit, random, width, height) {
  ctx.fillStyle = 'rgba(90,92,88,.55)';
  for (let y = .01 * unit; y < height; y += .018 * unit) for (let x = .01 * unit; x < width; x += (.04 + random() * .03) * unit) ctx.fillRect(x, y, (.025 + random() * .02) * unit, .005 * unit);
} };
/** Pale earth, warm and a little fibrous. */
const EARTH: PaperStyle = { base: '#c6bd9f', shade: ['120,96,62', .07], light: ['255,250,235', .14],
  fibres: { every: 55, darkShare: .5, dark: '110,88,58', darkAlpha: [.06, .08], pale: '255,250,235', paleAlpha: [.18, .2] } };
/** Moss: green felt, its fibres denser and darker. */
const MOSS_FELT: PaperStyle = { base: '#8d9a6a', shade: ['52,70,34', .1], light: ['220,230,190', .12],
  fibres: { every: 30, darkShare: .55, dark: '52,72,36', darkAlpha: [.12, .14], pale: '206,218,168', paleAlpha: [.16, .18] } };
function paperFace(shape: SceneryShape, style: PaperStyle, seed: number): THREE.CanvasTexture | undefined {
  if (typeof document === 'undefined') return;
  const perUnit = 320, width = Math.ceil((shape.maxX - shape.minX) * perUnit), height = Math.ceil((shape.maxY - shape.minY) * perUnit);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const random = seeded(seed), { shade, light, fibres } = style;
  ctx.fillStyle = style.base; ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < width * height / 5000; i++) {
    const x = random() * width, y = random() * height, r = 24 + random() * 70, shaded = random() < .5, [rgb, strength] = shaded ? shade : light;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, `rgba(${rgb},${strength})`); cloud.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = cloud; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < width * height / fibres.every; i++) {
    const x = random() * width, y = random() * height, angle = random() * Math.PI * 2, length = 5 + random() * 15, bend = (random() - .5) * length * .7;
    const cos = Math.cos(angle), sin = Math.sin(angle), dark = random() < fibres.darkShare;
    ctx.strokeStyle = dark ? `rgba(${fibres.dark},${(fibres.darkAlpha[0] + random() * fibres.darkAlpha[1]).toFixed(3)})` : `rgba(${fibres.pale},${(fibres.paleAlpha[0] + random() * fibres.paleAlpha[1]).toFixed(3)})`;
    ctx.lineWidth = .6 + random() * .8;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + cos * length / 2 - sin * bend, y + sin * length / 2 + cos * bend, x + cos * length, y + sin * length); ctx.stroke();
  }
  style.mark?.(ctx, perUnit, random, width, height);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

/** Each piece's extent about its own middle, and where its pin goes. */
export const SCENERY_SHAPES: Record<SceneryKind, SceneryShape> = {
  crate: { minX: -.48, maxX: .48, minY: -.31, maxY: .52, pin: [0, .195] },
  stall: { minX: -1.45, maxX: 1.45, minY: -2.15, maxY: 1.75, pin: [0, 1.55] },
  bunting: { minX: -1.65, maxX: 1.65, minY: -.53, maxY: .01, pin: [0, -.2] },
  fish: { minX: -.27, maxX: .27, minY: -.11, maxY: .11, pin: [-.02, 0] },
  ticket: ticketExtent(),
  twig: twigExtent(),
  snowbank: { minX: -1.7, maxX: 1.7, minY: -.35, maxY: .30, pin: [-1.53, -.025] },
  'bare-tree': extent(TREE.flatMap(limb), [-.02, 1.62]),
  'young-tree': extent(YOUNG_TREE.flatMap(limb), [.0, .5]),
  snowfield: extent(SNOWFIELD, [-1.5, -.12]),
  drift: extent(DRIFT, [-.82, -.08]),
  pavement: extent(PAVEMENT, [-1.52, -.02]),
  planter: extent([...PLANTER, ...PLANTER_RIM, ...SHRUBS.flat()], [-.5, -.1]),
  doorway: { minX: -.87, maxX: .87, minY: -1.95, maxY: 1.95, pin: [0, 1.895] },
  paving: extent(PAVING.flat(), [-1.43, .02]),
  flagstones: extent(FLAGSTONES.flat(), [-.19, 0]),
  'lemon-tray': extent([...LEMONS.flat(), ...LEAVES.flat(), ...TRAY_LINING, ...TRAY], [-.4, -.12]),
  'garden-ground': extent(GARDEN, [-1.26, -.06]),
  'grass-edge': extent([...GRASS_BANK, ...GRASS.flat()], [-.86, -.17]),
  puddle: { minX: -1.6, maxX: 1.6, minY: -.32, maxY: .32, pin: [-1.35, -.02] },
  'proof-line': { minX: -1.69, maxX: 1.69, minY: -.092, maxY: .034, pin: [-1.66, 0] },
  'upper-proof': { minX: -.32, maxX: .32, minY: -.32, maxY: .41, pin: [0, .368] },
  'lower-proof': { minX: -.32, maxX: .32, minY: -.32, maxY: .41, pin: [0, .368] },
};

const WOOD = '#7c5634', DARK_WOOD = '#5a3c24', RED = '#9c3a2e', CREAM = '#efe4cf', INDIGO = '#2c4a63', TEAL = '#3d6b68', CORD = '#3b2a1c';
const LAYER = .00012;
const TICKET_CARD = '#f1e6cc';

/**
 * The ticket's printed face, drawn once per ticket. Where there is no page to draw
 * on (the checks that run without a browser), the ticket is plain card.
 */
function ticketFace(): THREE.CanvasTexture | undefined {
  if (typeof document === 'undefined') return;
  const scale = 800, canvas = document.createElement('canvas'); canvas.width = TICKET_WIDTH * scale; canvas.height = TICKET_HEIGHT * scale;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const w = canvas.width, h = canvas.height, tear = w * .8;
  ctx.fillStyle = TICKET_CARD; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = RED; ctx.lineWidth = 5; ctx.strokeRect(22, 22, tear - 44, h - 44);
  ctx.lineWidth = 2; ctx.strokeRect(34, 34, tear - 68, h - 68);
  // The line it was torn along: a row of dashes just inside the tear.
  ctx.setLineDash([10, 9]); ctx.lineWidth = 3; ctx.strokeStyle = '#8b7a66'; ctx.beginPath(); ctx.moveTo(tear + 4, 10); ctx.lineTo(tear + 4, h - 10); ctx.stroke(); ctx.setLineDash([]);
  const middle = tear / 2; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2b2420'; ctx.font = "600 50px Georgia, 'Times New Roman', serif";
  ctx.fillText(TICKET_WORDS[0].toUpperCase().split('').join('\u200a'), middle, h * .36, tear - 96);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(middle, h * .53, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(middle - 150, h * .53 - 1.5, 120, 3); ctx.fillRect(middle + 30, h * .53 - 1.5, 120, 3);
  ctx.font = "italic 600 60px Georgia, 'Times New Roman', serif"; ctx.fillText(TICKET_WORDS[1], middle, h * .71, tear - 96);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
}

export function makeScenery(kind: SceneryKind): THREE.Group {
  const group = new THREE.Group(), materials = new Map<string, THREE.Material>();
  const card = (color: string) => materials.get(color) ?? materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .96, metalness: 0, side: THREE.DoubleSide })).get(color)!;
  let layer = 0;
  /** `part` names a mesh so a check can find, say, a stall's posts. */
  const add = (shape: THREE.Shape, color: string, raise = true, part = '') => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape, 18), card(color)); mesh.name = part;
    if (raise) layer++;
    mesh.position.z = layer * LAYER; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  };
  const polygon = (points: readonly Point[]) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  /**
   * Card with a paper face: one or more outlines cut from the same sheet, its
   * face mapped across the piece's whole extent so neighbouring cuts match.
   */
  const faced = (outlines: readonly (readonly Point[])[], style: PaperStyle, seed: number, part: string, raise = true) => {
    if (raise) layer++;
    const { minX, maxX, minY, maxY } = SCENERY_SHAPES[kind], geometry = new THREE.ShapeGeometry(outlines.map(polygon), 18), { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) - minX) / (maxX - minX), (position.getY(i) - minY) / (maxY - minY));
    const face = paperFace(SCENERY_SHAPES[kind], style, seed);
    const material = new THREE.MeshStandardMaterial({ color: face ? '#ffffff' : style.base, map: face ?? null, roughness: .97, metalness: 0, side: THREE.DoubleSide });
    materials.set(part, material);
    const mesh = new THREE.Mesh(geometry, material); mesh.name = part; mesh.position.z = layer * LAYER; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  };
  const rect = (x0: number, y0: number, x1: number, y1: number) => polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);

  if (kind === 'crate') {
    // Tails of the catch show above the top board; the gaps between boards show the cork.
    for (const [x, color] of [[-.24, INDIGO], [.02, TEAL], [.26, INDIGO]] as const)
      add(polygon([[x - .035, .2], [x - .1, .52], [x, .44], [x + .1, .52], [x + .035, .2]]), color, false);
    for (const y of [-.31, -.1, .11]) add(rect(-.48, y, .48, y + .17), WOOD, y === -.31);
    layer++;
    for (const x of [-.39, .39]) add(rect(x - .05, -.31, x + .05, .28), DARK_WOOD, false);
  } else if (kind === 'puddle') {
    const outline: Point[] = [[-1.6,-.03],[-1.37,.16],[-.98,.13],[-.67,.28],[-.28,.22],[.12,.32],[.65,.17],[1.13,.24],[1.6,.05],[1.37,-.17],[.91,-.22],[.43,-.18],[.02,-.32],[-.46,-.22],[-.91,-.26],[-1.32,-.15]];
    add(polygon(outline), '#c7d4d0', true, 'puddle');
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#c7d4d0'; ctx.fillRect(0, 0, 1024, 256);
        // Fragments of three newspaper columns, visible through a pale blue wash.
        ctx.fillStyle = '#899b98';
        for (let column = 0; column < 4; column++) {
          const left = 22 + column * 258;
          ctx.fillRect(left, 20, 170, 8); ctx.fillRect(left, 33, 210, 5);
          for (let row = 0; row < 22; row++) {
            const end = row % 7 === 6 ? 112 : 216;
            for (let word = 0; word < end; word += 27) ctx.fillRect(left + word, 49 + row * 9, 18 + (row + word) % 5, 2);
          }
        }
        const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
        const sheet = group.children[0] as THREE.Mesh<THREE.ShapeGeometry, THREE.MeshStandardMaterial>;
        const { position, uv } = sheet.geometry.attributes;
        for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 3.2 + .5, position.getY(i) / .64 + .5);
        sheet.material.map = texture; sheet.material.color.set('#ffffff');
      }
    }
    // Two scraps suggest reflected light on the surface.
    add(polygon([[-.82,-.15],[-.30,-.13],[-.17,-.10],[-.69,-.11]]), '#e9eeea');
    add(polygon([[.52,.12],[1.06,.10],[1.18,.14],[.65,.16]]), '#e9eeea');
  } else if (kind === 'snowbank') {
    const bank = new THREE.Shape();
    bank.moveTo(-1.7, -.15);
    bank.quadraticCurveTo(-1.37, .22, -.91, .18);
    bank.quadraticCurveTo(-.35, .12, .18, .27);
    bank.quadraticCurveTo(.88, .38, 1.70, .04);
    bank.lineTo(1.56, -.20); bank.lineTo(.94, -.24); bank.lineTo(.36, -.35);
    bank.lineTo(-.51, -.30); bank.lineTo(-1.21, -.35); bank.closePath();
    add(bank, '#edf1ed');
    // Each impression has a separate sole and heel cut from blue-grey paper.
    layer++;
    for (const [x,y,angle] of [[.22,-.10,-.18],[.60,.10,.03],[.98,-.10,-.27],[1.32,.08,-.07]]) {
      const sole = new THREE.Shape();
      sole.absellipse(x, y, .10, .048, 0, 2*Math.PI, false, angle);
      add(sole, '#acbcc2', false);
      add(polygon([[x-.16, y-.033],[x-.12,y-.038],[x-.12,y+.03],[x-.16,y+.027]]), '#a2b4bf', false);
    }
  } else if (kind === 'stall') {
    // Two poles, a counter at waist height and a striped awning. Open underneath, so the board still shows between the friends.
    for (const x of [-1.32, 1.32]) add(rect(x - .035, -2.15, x + .035, 1.3), DARK_WOOD, x < 0, 'post');
    add(rect(-1.4, -.85, 1.4, -.71), WOOD, true, 'counter');
    layer++;
    const stripes = 8, width = 2.9 / stripes;
    for (let i = 0; i < stripes; i++) {
      const x0 = -1.45 + i * width, stripe = new THREE.Shape();
      stripe.moveTo(x0, 1.75); stripe.lineTo(x0, 1.25); stripe.absarc(x0 + width / 2, 1.25, width / 2, Math.PI, Math.PI * 2); stripe.lineTo(x0 + width, 1.75); stripe.closePath();
      add(stripe, i % 2 ? CREAM : RED, false, 'awning');
    }
  } else if (kind === 'bunting') {
    // A cord that sags a little, and eight flags hanging from it.
    const half = 1.65, sag = (x: number) => -.2 * (1 - (x / half) ** 2);
    const top: Point[] = [], bottom: Point[] = [];
    for (let i = 0; i <= 24; i++) { const x = -half + i * half / 12; top.push([x, sag(x) + .009]); bottom.push([x, sag(x) - .009]); }
    add(polygon([...top, ...bottom.reverse()]), CORD);
    layer++;
    for (let i = 0; i < 8; i++) {
      const x = -1.47 + i * .42, y = Math.min(sag(x - .14), sag(x + .14)) + .01;
      add(polygon([[x - .14, y], [x + .14, y], [x, y - .32]]), [RED, CREAM, INDIGO][i % 3], false);
    }
  } else if (kind === 'proof-line') {
    const upper: Point[] = [], lower: Point[] = [];
    for (let i = 0; i <= 32; i++) {
      const x = (i / 16 - 1) * 1.66;
      const y = -.08 * (1 - (x / 1.66) ** 2);
      upper.push([x, y + .009]); lower.push([x, y - .009]);
    }
    add(polygon([...upper, ...lower.reverse()]), CORD);
    for (const x of [-1.66, 1.66]) add(new THREE.Shape().absarc(x, 0, .03, 0, Math.PI * 2), '#a47b47');
  } else if (kind === 'upper-proof' || kind === 'lower-proof') {
    add(rect(-.32, -.32, .32, .32), '#f3ecdf', true, 'proof');
    if (typeof document !== 'undefined') {
      const start = kind === 'upper-proof' ? APRON_WAVE_STARTS.bib : APRON_WAVE_STARTS.lower;
      const ink = new THREE.CanvasTexture(paperCanvas(borderPrint, 'front', start.turns, start, 384));
      ink.colorSpace = THREE.SRGBColorSpace;
      applySheetOrientation(ink, 'front', start.turns);
      const sheet = group.children[0] as THREE.Mesh<THREE.ShapeGeometry, THREE.MeshStandardMaterial>;
      const { position, uv } = sheet.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        uv.setXY(i, position.getX(i) / .64 + .5, position.getY(i) / .64 + .5);
      }
      sheet.material.map = ink; sheet.material.color.set('#ffffff');
    }
    // A little spring clip straddles the top edge; its wire handles meet the cord.
    add(polygon([[-.064,.287],[.064,.287],[.05,.343],[-.05,.343]]), '#393e3a');
    add(rect(-.064,.284,.064,.296), '#798177');
    const wire = new THREE.Shape();
    wire.moveTo(-.038, .331); wire.lineTo(-.026, .387);
    wire.quadraticCurveTo(-.025, .41, 0, .41); wire.quadraticCurveTo(.025, .41, .026, .387);
    wire.lineTo(.038, .331); wire.lineTo(.029, .331); wire.lineTo(.018, .385);
    wire.quadraticCurveTo(.016, .401, 0, .401); wire.quadraticCurveTo(-.016, .401, -.018, .385);
    wire.lineTo(-.029, .331); wire.closePath(); add(wire, '#777768');
  } else if (kind === 'snowfield' || kind === 'drift') {
    if (kind === 'snowfield') {
      faced([SNOWFIELD], felt('#e9edee'), 11, 'snow');
      layer++;
      for (const [x, y, angle] of SNOWFIELD_PRINTS) {
        const sole = new THREE.Shape(); sole.absellipse(x, y, .10, .048, 0, 2 * Math.PI, false, angle);
        add(sole, '#b3c2c8', false, 'print');
        add(polygon([[x - .16, y - .033], [x - .12, y - .038], [x - .12, y + .03], [x - .16, y + .027]]), '#a8b8c2', false, 'print');
      }
    } else {
      faced([DRIFT], felt('#d9e1e5'), 23, 'drift');
      faced([DRIFT_FRONT], felt('#f2f4f3'), 37, 'drift-front');
    }
  } else if (kind === 'pavement') {
    faced([PAVEMENT], WET_PAVEMENT, 41, 'pavement');
  } else if (kind === 'planter') {
    layer++;
    SHRUBS.forEach((shrub, i) => add(polygon(shrub), ['#62735a', '#6b7c60', '#5b6c52'][i], false, 'shrub'));
    faced([PLANTER], STONE('#8c8a80'), 79, 'planter');
    faced([PLANTER_RIM], STONE('#a6a49a'), 83, 'rim');
  } else if (kind === 'doorway') {
    // A shop doorway: a wall cut round a framed door, a step, and a small awning above.
    add(rect(-.78, -1.9, .78, 1.38), '#9aa3a0', true, 'wall');
    add(rect(-.5, -1.84, .5, 1.24), '#e4dccb', true, 'frame');
    add(rect(-.4, -1.84, .4, 1.14), '#3f5056', true, 'door');
    layer++;
    add(rect(-.3, .28, .3, .98), '#c9d0c6', false, 'window');
    for (const [y0, y1] of [[-1.62, -.86], [-.7, .08]] as const) add(rect(-.3, y0, .3, y1), '#4a5c62', false, 'panel');
    add(new THREE.Shape().absarc(.29, -.4, .035, 0, Math.PI * 2), '#b39659', false, 'handle');
    add(rect(-.62, -1.95, .62, -1.82), '#858b89', true, 'step');
    const stripes = 6, width = 1.7 / stripes;
    for (let i = 0; i < stripes; i++) {
      const x0 = -.85 + i * width, stripe = new THREE.Shape();
      stripe.moveTo(x0, 1.86); stripe.lineTo(x0, 1.5); stripe.absarc(x0 + width / 2, 1.5, width / 2, Math.PI, Math.PI * 2); stripe.lineTo(x0 + width, 1.86); stripe.closePath();
      add(stripe, i % 2 ? '#e2dbcc' : '#5f7268', i === 0, 'awning');
    }
    add(rect(-.87, 1.84, .87, 1.95), '#46534f', true, 'awning-bar');
  } else if (kind === 'paving' || kind === 'flagstones') {
    faced(kind === 'paving' ? PAVING : FLAGSTONES, STONE('#b8b1a2'), kind === 'paving' ? 53 : 57, 'paving');
  } else if (kind === 'lemon-tray') {
    // A low kraft tray lined with newspaper, a few lemons heaped above its rim.
    faced([TRAY_LINING], NEWSPRINT, 59, 'lining');
    layer++;
    for (const lemon of LEMONS) add(polygon(lemon), '#d3b34f', false, 'lemon');
    layer++;
    for (const leaf of LEAVES) add(polygon(leaf), '#6d7b52', false, 'leaf');
    faced([TRAY], KRAFT, 61, 'tray');
  } else if (kind === 'garden-ground') {
    faced([GARDEN], EARTH, 67, 'ground');
    faced(MOSS, MOSS_FELT, 71, 'moss');
    layer++;
    add(polygon(STONE_OUTLINE), '#9e9b92', false, 'stone');
    add(polygon(STONE_TOP), '#b7b3a9', true, 'stone');
  } else if (kind === 'grass-edge') {
    faced([GRASS_BANK], MOSS_FELT, 73, 'bank');
    layer++;
    GRASS.forEach((blade, i) => add(polygon(blade), ['#c3c59a', '#aeb586', '#d2cfa6'][i % 3], false, 'grass'));
  } else if (kind === 'bare-tree' || kind === 'young-tree') {
    layer++;
    for (const part of kind === 'bare-tree' ? TREE : YOUNG_TREE) add(polygon(limb(part)), kind === 'bare-tree' ? '#3b2a1e' : '#6f5f52', false, 'tree');
  } else if (kind === 'twig') {
    layer++;
    for (const part of TWIG) add(polygon(limb(part)), DARK_WOOD, false, 'twig');
  } else if (kind === 'ticket') {
    const geometry = new THREE.ShapeGeometry(polygon(TICKET)), position = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
    for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) + TICKET_WIDTH / 2) / TICKET_WIDTH, (position.getY(i) + TICKET_HEIGHT / 2) / TICKET_HEIGHT);
    geometry.rotateZ(TICKET_TILT);
    const face = ticketFace(), material = new THREE.MeshStandardMaterial({ color: face ? '#ffffff' : TICKET_CARD, map: face ?? null, roughness: .96, metalness: 0, side: THREE.DoubleSide });
    materials.set('ticket', material);
    const mesh = new THREE.Mesh(geometry, material); mesh.name = 'ticket'; mesh.position.z = ++layer * LAYER; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
  } else {
    // One cut fish, to lay on a counter or in a crate.
    const body = new THREE.Shape(); body.moveTo(-.27, 0); body.quadraticCurveTo(-.1, .13, .12, .04); body.lineTo(.27, .11); body.lineTo(.22, 0); body.lineTo(.27, -.11); body.lineTo(.12, -.04);
    body.quadraticCurveTo(-.1, -.13, -.27, 0);
    add(body, INDIGO);
    add(new THREE.Shape().absarc(-.17, .015, .016, 0, Math.PI * 2), CREAM);
  }
  group.userData.decor = 'scenery'; group.userData.kind = kind; group.userData.shape = SCENERY_SHAPES[kind];
  group.userData.materials = [...materials.values()];
  return group;
}
