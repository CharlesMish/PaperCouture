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

export const SCENERY_NAMES: Record<SceneryKind, string> = { crate: 'Crate', stall: 'Stall', bunting: 'Bunting', fish: 'Fish', ticket: 'Recital ticket', twig: 'Bare twig', snowbank: 'Snow with bootprints', puddle: 'Newspaper puddle', snowfield: 'Snowfield with bootprints', 'bare-tree': 'Bare tree', 'young-tree': 'Young tree', drift: 'Snowdrift, in front', 'proof-line': 'Drying line', 'upper-proof': `Proof · ${APRON_WAVE_STARTS.bib.name}`, 'lower-proof': `Proof · ${APRON_WAVE_STARTS.lower.name}` };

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

/** Pieces that stand in front of the dolls and their clothes rather than behind them. One is picked up before anything it covers. */
export const FRONT_SCENERY: ReadonlySet<SceneryKind> = new Set<SceneryKind>(['drift']);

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
 * Felt paper: a pale sheet with faint clouding and short fibres lying every which
 * way. Kept quiet so the clothes standing on it stay the crispest thing on the board.
 */
function feltFace(shape: SceneryShape, base: string, seed: number): THREE.CanvasTexture | undefined {
  if (typeof document === 'undefined') return;
  const perUnit = 320, width = Math.ceil((shape.maxX - shape.minX) * perUnit), height = Math.ceil((shape.maxY - shape.minY) * perUnit);
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  const random = seeded(seed);
  ctx.fillStyle = base; ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < width * height / 5000; i++) {
    const x = random() * width, y = random() * height, r = 24 + random() * 70, shade = random() < .5;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, shade ? 'rgba(128,146,160,.07)' : 'rgba(255,255,255,.2)'); cloud.addColorStop(1, shade ? 'rgba(128,146,160,0)' : 'rgba(255,255,255,0)');
    ctx.fillStyle = cloud; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < width * height / 42; i++) {
    const x = random() * width, y = random() * height, angle = random() * Math.PI * 2, length = 5 + random() * 15, bend = (random() - .5) * length * .7;
    const cos = Math.cos(angle), sin = Math.sin(angle), shade = random() < .42;
    ctx.strokeStyle = shade ? `rgba(112,132,146,${(.06 + random() * .08).toFixed(3)})` : `rgba(255,255,255,${(.3 + random() * .35).toFixed(3)})`;
    ctx.lineWidth = .6 + random() * .8;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + cos * length / 2 - sin * bend, y + sin * length / 2 + cos * bend, x + cos * length, y + sin * length); ctx.stroke();
  }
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
    // Felt over the whole sheet; its fibres are mapped across the piece's own extent.
    const felt = (outline: readonly Point[], base: string, seed: number, part: string) => {
      add(polygon(outline), base, true, part);
      const sheet = group.children.at(-1) as THREE.Mesh<THREE.ShapeGeometry, THREE.MeshStandardMaterial>, face = feltFace(SCENERY_SHAPES[kind], base, seed);
      if (!face) return;
      const { minX, maxX, minY, maxY } = SCENERY_SHAPES[kind], { position, uv } = sheet.geometry.attributes;
      for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) - minX) / (maxX - minX), (position.getY(i) - minY) / (maxY - minY));
      sheet.material = new THREE.MeshStandardMaterial({ color: '#ffffff', map: face, roughness: .97, metalness: 0, side: THREE.DoubleSide });
      materials.set(part, sheet.material);
    };
    if (kind === 'snowfield') {
      felt(SNOWFIELD, '#e9edee', 11, 'snow');
      layer++;
      for (const [x, y, angle] of SNOWFIELD_PRINTS) {
        const sole = new THREE.Shape(); sole.absellipse(x, y, .10, .048, 0, 2 * Math.PI, false, angle);
        add(sole, '#b3c2c8', false, 'print');
        add(polygon([[x - .16, y - .033], [x - .12, y - .038], [x - .12, y + .03], [x - .16, y + .027]]), '#a8b8c2', false, 'print');
      }
    } else {
      felt(DRIFT, '#d9e1e5', 23, 'drift');
      felt(DRIFT_FRONT, '#f2f4f3', 37, 'drift-front');
    }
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
