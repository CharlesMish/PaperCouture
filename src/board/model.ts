import { garmentIdFrom } from '../fold/garments';
import { validFoldChoices, type RefoldPattern } from '../fold/garmentOptions';
export type { RefoldPattern } from '../fold/garmentOptions';
import type { BoardFormat } from './layout';
import type { StartingPaperSize } from '../fold/paperSize';

/** Posed vertices are the authoritative drawing. Eligible captures also remember their fold pattern. */
export const BOARD_KEY = 'paper-couture.pinboard.v1';
export const MAX_PIECES = 12;
export const MAX_SAVE_LENGTH = 2_000_000;
export const BACKGROUNDS = { Linen: '#d3c8b5', Rose: '#c4a09f', Slate: '#59646a' };
export type Background = keyof typeof BACKGROUNDS;
export interface PaperRecipe { id: string; turns: number; position: { x: number; y: number }; side: 'front' | 'back' }
export interface Surface {
  kind: 'paper' | 'line'; color: number[]; side: number; opacity: number;
  transparent: boolean; depthWrite: boolean; vertexColors: boolean; paper?: PaperRecipe;
}
export interface FrozenPiece {
  geometries: { position: number[]; normal?: number[]; uv?: number[]; color?: number[] }[];
  materials: Surface[];
  parts: { geometry: number; material: number; matrix: number[]; kind: 'mesh' | 'lines' }[];
}
export type GuideId = 'one' | 'left' | 'right';
export interface GuideTransform { x: number; y: number; scale: number }
export const FIGURE_HAIR = ['bob', 'bun', 'long'] as const;
export type FigureHair = typeof FIGURE_HAIR[number];
/** How one cut paper figure is posed. Degrees. Absent fields are the plain standing figure. */
export interface FigureLook {
  hair?: FigureHair;
  /** Head tilt, clockwise as seen: positive leans toward the viewer's right. */
  head?: number;
  /** Forearm on the viewer's left and right: 0 hangs, 90 is level, 150 waves. */
  left?: number;
  right?: number;
}
/** Cut card scenery pinned behind the dolls. It stays where it is pinned: no doll wears, holds or carries it. */
export const SCENERY_KINDS = ['crate', 'stall', 'bunting', 'fish', 'ticket', 'twig', 'snowbank', 'puddle', 'proof-line', 'upper-proof', 'lower-proof', 'snowfield', 'bare-tree', 'young-tree', 'drift', 'pavement', 'planter', 'doorway', 'paving', 'flagstones', 'lemon-tray', 'garden-ground', 'grass-edge'] as const;
export type SceneryKind = typeof SCENERY_KINDS[number];
export interface SceneryPiece { id: string; kind: SceneryKind; x: number; y: number }
export const MAX_SCENERY = 8;
export const FIGURE_HEAD_LIMIT = 20;
export const FIGURE_ARM_LIMIT = 170;
export interface BoardAppearance {
  surface: 'natural' | 'rose' | 'slate' | 'linen';
  /** Use the classic background colour with this arrangement. Older readers use its last finish. */
  originalBackground?: true;
  pins: 'none' | 'brass' | 'pearl' | 'red' | 'white' | 'black';
  guide: 'none' | 'one' | 'two';
  lighting: 'soft' | 'clear' | 'warm';
  guideInPhoto: boolean;
  guideTransforms?: Partial<Record<GuideId, GuideTransform>>;
  /** Absent means the original outline. A paper figure is cut card that clothes are pinned on. */
  guideStyle?: 'outline' | 'paper';
  figures?: Partial<Record<GuideId, FigureLook>>;
  /** In pinning order: later pieces lie over earlier ones, and all lie behind the guide and every paper piece. */
  scenery?: SceneryPiece[];
}
export const visibleSurface = (a?: BoardAppearance) => a && !a.originalBackground ? a.surface : 'original';
export const defaultAppearance = (): BoardAppearance => ({ surface: 'natural', pins: 'brass', guide: 'none', lighting: 'soft', guideInPhoto: false });
export const pieceTiltLimit = (design?: string) => design === "mitten-left" || design === "mitten-right" ? 45 : 12;
export interface BoardItem { pair?: { id: string; matched: boolean }; foldRecipe?: RefoldPattern; id: string; title: string; snapshot: FrozenPiece; x: number; y: number; tilt: number; paperSize?: StartingPaperSize; pin?: { x: number; y: number } }
export interface BoardState { version: 1; format?: BoardFormat; background: Background; selected: string | null; items: BoardItem[]; appearance?: BoardAppearance }
export const emptyBoard = (): BoardState => ({ version: 1, background: 'Linen', selected: null, items: [] });
export function copyBoard(s: BoardState): BoardState {
  // Geometry and paper descriptions are immutable and may be shared by Undo states.
  return { ...s, ...(s.appearance ? { appearance: { ...s.appearance,
    ...(s.appearance.guideTransforms ? { guideTransforms: Object.fromEntries(Object.entries(s.appearance.guideTransforms).map(([id, pose]) => [id, { ...pose }])) } : {}),
    ...(s.appearance.figures ? { figures: Object.fromEntries(Object.entries(s.appearance.figures).map(([id, look]) => [id, { ...look }])) } : {}),
    ...(s.appearance.scenery ? { scenery: s.appearance.scenery.map(piece => ({ ...piece })) } : {}) } } : {}),
    items: s.items.map(item => ({ ...item, ...(item.pair ? { pair: { ...item.pair } } : {}), ...(item.pin ? { pin: { ...item.pin } } : {}) })) };
}

const numeric = (v: unknown, limit: number) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= limit;
const vector = (v: unknown, length: number, limit: number): v is number[] => Array.isArray(v) && v.length === length && v.every(n => numeric(n, limit));
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

/** Reject the entire unsupported/damaged record and leave its bytes untouched. */
export function parseBoard(raw: string, paperIds: readonly string[]): BoardState {
  if (raw.length > MAX_SAVE_LENGTH) throw new Error('Board is too large');
  const s: unknown = JSON.parse(raw);
  if (!record(s) || s.version !== 1 || (s.format !== undefined && s.format !== 'standard' && s.format !== 'roomy') || typeof s.background !== 'string' || !Object.hasOwn(BACKGROUNDS, s.background)
    || !Array.isArray(s.items) || s.items.length > MAX_PIECES) throw new Error('Unsupported board');
  const ids = new Set<string>();
  if (s.appearance !== undefined) {
    const a = s.appearance;
    if (!record(a) || typeof a.surface !== 'string' || !['natural', 'rose', 'slate', 'linen'].includes(a.surface)
      || (a.originalBackground !== undefined && a.originalBackground !== true)
      || typeof a.pins !== 'string' || !['none', 'brass', 'pearl', 'red', 'white', 'black'].includes(a.pins)
      || typeof a.guide !== 'string' || !['none', 'one', 'two'].includes(a.guide)
      || typeof a.lighting !== 'string' || !['soft', 'clear', 'warm'].includes(a.lighting)
      || typeof a.guideInPhoto !== 'boolean') throw new Error('Invalid board finish');
    if (a.guideTransforms !== undefined) {
      const poses = a.guideTransforms;
      if (!record(poses) || Object.keys(poses).some(id => !['one', 'left', 'right'].includes(id))) throw new Error('Invalid figure guides');
      for (const pose of Object.values(poses)) if (!record(pose) || !numeric(pose.x, 4) || !numeric(pose.y, 4)
        || !numeric(pose.scale, 1.5) || Number(pose.scale) < .5) throw new Error('Invalid figure guide position');
    }
    if (a.guideStyle !== undefined && a.guideStyle !== 'outline' && a.guideStyle !== 'paper') throw new Error('Invalid figure style');
    if (a.figures !== undefined) {
      const looks = a.figures;
      if (!record(looks) || Object.keys(looks).some(id => !['one', 'left', 'right'].includes(id))) throw new Error('Invalid paper figures');
      for (const look of Object.values(looks)) if (!record(look)
        || Object.keys(look).some(k => !['hair', 'head', 'left', 'right'].includes(k))
        || (look.hair !== undefined && !(FIGURE_HAIR as readonly unknown[]).includes(look.hair))
        || (look.head !== undefined && !numeric(look.head, FIGURE_HEAD_LIMIT))
        || [look.left, look.right].some(arm => arm !== undefined && (!numeric(arm, FIGURE_ARM_LIMIT) || Number(arm) < 0))) throw new Error('Invalid paper figure');
    }
    if (a.scenery !== undefined) {
      const scenery = a.scenery, seen = new Set<string>();
      if (!Array.isArray(scenery) || scenery.length > MAX_SCENERY) throw new Error('Invalid scenery');
      for (const piece of scenery) {
        if (!record(piece) || Object.keys(piece).some(k => !['id', 'kind', 'x', 'y'].includes(k)) || !text(piece.id, 80) || seen.has(piece.id as string)
          || !(SCENERY_KINDS as readonly unknown[]).includes(piece.kind) || !numeric(piece.x, 4) || !numeric(piece.y, 4)) throw new Error('Invalid scenery piece');
        seen.add(piece.id as string);
      }
    }
  }
  for (const item of s.items) {
    if (!record(item) || !text(item.id, 80) || ids.has(item.id) || !text(item.title, 180)
      || !numeric(item.x, 4) || !numeric(item.y, 4) || !numeric(item.tilt, pieceTiltLimit(record(item.foldRecipe) ? String(item.foldRecipe.design) : undefined)) || !record(item.snapshot)) throw new Error('Invalid piece');
    ids.add(item.id);
    if (item.pair !== undefined && (!record(item.pair) || !text(item.pair.id, 80) || typeof item.pair.matched !== 'boolean'
      || Object.keys(item.pair).some(k => !['id', 'matched'].includes(k)))) throw new Error('Invalid pair');
    if (item.pin !== undefined && (!record(item.pin) || !numeric(item.pin.x, 8) || !numeric(item.pin.y, 8))) throw new Error('Invalid pin position');
    // Descriptive only: the scale is already baked into snapshot matrices. Never
    // infer this field for legacy records or apply it again when restoring.
    if (item.paperSize !== undefined) {
      const size = item.paperSize;
      const side = (v: unknown) => numeric(v, 30) && Number(v) > 0;
      if (!record(size) || !side(size.sideCm) || (size.companionCm !== undefined
        && (!Array.isArray(size.companionCm) || size.companionCm.length > 3 || !size.companionCm.every(side)))) throw new Error('Invalid paper size');
    }
    if (item.refold !== undefined && item.foldRecipe !== undefined) throw new Error('Conflicting refold patterns');
    for (const field of ['refold', 'foldRecipe'] as const) {
      const pattern = item[field];
      if (pattern === undefined) continue;
      if (!record(pattern) || typeof pattern.design !== 'string' || !record(item.paperSize))
        throw new Error('Invalid refold pattern');
      const companions = item.paperSize.companionCm;
      if (pattern.design === 'umbrella') {
        if (!Array.isArray(companions) || companions.length !== 1
          || Math.abs(Number(companions[0]) - Math.round(Number(item.paperSize.sideCm) * .8 * 100) / 100) > 1e-8)
          throw new Error('Invalid umbrella handle square');
      } else if (Array.isArray(companions) && companions.length) throw new Error('Invalid refold pattern');
      const design = garmentIdFrom(pattern.design);
      if (design !== pattern.design || (field === 'refold' && design !== 'skirt' && design !== 'apron') || !validFoldChoices(design, pattern))
        throw new Error('Invalid refold pattern');
    }
    // Read the early skirt/apron alias once, at the boundary. Loading does not
    // write storage; the next deliberate board edit saves the canonical name.
    if (item.refold !== undefined) { item.foldRecipe = item.refold; delete item.refold; }
    const p = item.snapshot;
    if (!Array.isArray(p.geometries) || !p.geometries.length || p.geometries.length > 16
      || !Array.isArray(p.materials) || !p.materials.length || p.materials.length > 16
      || !Array.isArray(p.parts) || !p.parts.length || p.parts.length > 24) throw new Error('Invalid snapshot');
    for (const g of p.geometries) {
      if (!record(g) || !Array.isArray(g.position) || !g.position.length || g.position.length > 60000
        || Object.keys(g).some(k => !['position', 'normal', 'uv', 'color'].includes(k))
        || g.position.length % 3 || !vector(g.position, g.position.length, 8)) throw new Error('Invalid vertices');
      const n = g.position.length / 3;
      for (const [key, size, limit] of [['normal', 3, 1.01], ['uv', 2, 2], ['color', 3, 1]] as const)
        if (g[key] !== undefined && !vector(g[key], n * size, limit)) throw new Error('Invalid attributes');
    }
    for (const m of p.materials) {
      if (!record(m) || !['paper', 'line'].includes(String(m.kind)) || !vector(m.color, 3, 1)
        || ![0, 1, 2].includes(m.side as number) || !numeric(m.opacity, 1) || Number(m.opacity) < 0
        || !['transparent', 'depthWrite', 'vertexColors'].every(k => typeof m[k] === 'boolean')) throw new Error('Invalid surface');
      if (m.paper !== undefined) {
        const r = m.paper;
        if (!record(r) || !paperIds.includes(String(r.id)) || ![0, 1, 2, 3].includes(r.turns as number)
          || !['front', 'back'].includes(String(r.side)) || !record(r.position)
          || !numeric(r.position.x, .5) || !numeric(r.position.y, .5)) throw new Error('Unknown paper');
      }
    }
    for (const part of p.parts) {
      if (!record(part) || !Number.isInteger(part.geometry) || !Number.isInteger(part.material)
        || Number(part.geometry) < 0 || Number(part.geometry) >= p.geometries.length
        || Number(part.material) < 0 || Number(part.material) >= p.materials.length
        || !['mesh', 'lines'].includes(String(part.kind)) || !vector(part.matrix, 16, 8)
        || part.matrix[3] !== 0 || part.matrix[7] !== 0 || part.matrix[11] !== 0 || part.matrix[15] !== 1) throw new Error('Invalid part');
    }
  }
  if (s.selected !== null && (typeof s.selected !== 'string' || !ids.has(s.selected))) throw new Error('Invalid selection');
  return s as unknown as BoardState;
}

/**
 * True when the board holds something a person arranged, so it is never replaced
 * without asking: a pinned piece, pinned scenery, a paper doll, or a guide that
 * has been moved or sized. Dolls count with no clothes on them.
 */
export function isArrangement(s: BoardState): boolean {
  const a = s.appearance;
  return s.items.length > 0 || !!a?.scenery?.length
    || (!!a && a.guide !== 'none' && (a.guideStyle === 'paper' || !!a.guideTransforms || !!a.figures));
}

export class BoardStore {
  private last: string | null = null;
  private blocked = false;
  constructor(private storage: () => Pick<Storage, 'getItem' | 'setItem'>, private paperIds: readonly string[] | (() => readonly string[])) {}
  /** Read a board from text under the same rules as the saved one. Nothing is stored. */
  parse(text: string): BoardState { return parseBoard(text, typeof this.paperIds === 'function' ? this.paperIds() : this.paperIds); }
  load(): BoardState {
    this.last = this.storage().getItem(BOARD_KEY);
    try { return this.last === null ? emptyBoard() : this.parse(this.last); }
    catch (error) { this.blocked = true; throw error; }
  }
  save(state: BoardState): void {
    if (this.blocked) throw new Error('Existing board could not be read; it has not been replaced.');
    const storage = this.storage();
    if (storage.getItem(BOARD_KEY) !== this.last) throw new Error('The saved board changed in another tab. It has not been replaced.');
    const next = JSON.stringify(state);
    if (next.length > MAX_SAVE_LENGTH) throw new Error('Board exceeds the local save limit.');
    this.parse(next);
    storage.setItem(BOARD_KEY, next); // Atomic: a quota failure leaves the previous record intact.
    this.last = next;
  }
}
