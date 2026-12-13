import * as THREE from 'three';
import source from '../../src/scenes/the-first-plum-blossom.board.json?raw';
import { restore } from '../../src/board/snapshot';
import { BoardDecor } from '../../src/board/presentation';
import { PAPER_FIGURE_NECK } from '../../src/board/decor';
import type { BoardState, BoardItem } from '../../src/board/model';
import { PARTS, type Area, type Part } from './garments';
/** `outerLayer` names a coat or capelet part that the workshop's worn panels
 * fit at the doll's neck whenever it is worn, with or without layers under it. */
export interface StageWardrobe { board: BoardState; parts: readonly Part[]; halfWidth?: number; halfHeight?: number; fitCapelet?: boolean; outerLayer?: Part }

/** Render the real captured folds and the workshop's split worn panels, never a
 * replacement illustration. The theatre uses these frontal paper cards. */
export class PaperDoll {
  private renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  private camera = new THREE.OrthographicCamera(-2.4, 2.4, 2.8, -2.8, .1, 30);
  private scene = new THREE.Scene();
  private decor = new BoardDecor();
  private board: BoardState;
  readonly parts: readonly Part[];
  readonly halfWidth: number;
  readonly halfHeight: number;
  private outerLayer?: Part;
  private groups = new Map<string, THREE.Group>();
  private looseGroups = new Map<Part, THREE.Group>();
  private ray = new THREE.Raycaster();
  readonly canvas = document.createElement('canvas');
  readonly loose = new Map<Part, HTMLCanvasElement>();
  readonly bounds = new Map<Part, THREE.Box3>();
  readonly feet: number;
  private key = '';
  private itemKey = '';
  private lastItems?: BoardItem[];
  private pins = false;
  private renders = 0;
  private measured?: { renders: number; box: Area };
  private bare?: { crown: number; sole: number };
  private worn: Record<Part, boolean> = { top: true, skirt: true, capelet: false };

  constructor(wardrobe?: StageWardrobe) {
    this.board = structuredClone(wardrobe?.board ?? JSON.parse(source));
    this.parts = wardrobe?.parts ?? PARTS;
    if (new Set(this.parts).size !== this.parts.length || this.parts.includes('doll') || this.parts.length !== this.board.items.length) throw new Error('Stage wardrobe parts must uniquely identify each item');
    // Plum keeps its capelet fit; `fitCapelet` stays as the legacy spelling.
    this.outerLayer = wardrobe ? wardrobe.outerLayer ?? (wardrobe.fitCapelet ? 'capelet' : undefined) : 'capelet';
    this.halfWidth = wardrobe?.halfWidth ?? 2.4; this.halfHeight = wardrobe?.halfHeight ?? 2.8;
    this.camera = new THREE.OrthographicCamera(-this.halfWidth, this.halfWidth, this.halfHeight, -this.halfHeight, .1, 30);
    this.renderer.setSize(this.halfWidth * 400, this.halfHeight * 400); this.renderer.setClearColor(0, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.camera.position.set(0, 0, 12);
    const fill = new THREE.HemisphereLight('#fff6ea', '#8f877a', 1.65);
    const key = new THREE.DirectionalLight('#fff9ef', 1.6); key.position.set(-1, 1.4, 12);
    this.scene.add(fill, key, this.decor.root);
    this.board.appearance!.scenery = [];
    this.board.appearance!.pins = 'none';
    const items = this.board.items.map((item, i) => ({ ...item, x: !wardrobe && i === 2 ? 0 : item.x }));
    this.setItems(items);
    this.decor.root.visible = true;
    this.canvas.width = this.halfWidth * 400; this.canvas.height = this.halfHeight * 400;
    this.update(Object.fromEntries(this.parts.map(p => [p, p !== 'capelet'])));
    this.feet = this.decor.guideRegion('one')!.min.y;
  }
  setItems(items: BoardItem[]) {
    if (items === this.lastItems) return;
    const previous = this.lastItems;
    this.lastItems = items;
    const key = JSON.stringify(items); if (key === this.itemKey) return;
    this.itemKey = key; this.key = '';
    // Most print edits change just one square. Other immutable captures can
    // keep both their textures and their rendered loose cards. A shuffled
    // wardrobe must rebuild the slots in the new stacking order.
    const sameOrder = previous && previous.length === items.length && items.every((item,i) => item.id === previous[i].id);
    const kept = new Set<string>();
    previous?.forEach((item,i) => {
      if (sameOrder && item === items[i] && JSON.stringify(item.snapshot) === JSON.stringify(this.board.items[i].snapshot)) {
        kept.add(item.id); return;
      }
      for (const group of [this.groups.get(item.id), this.looseGroups.get(this.parts[i])]) {
        group?.removeFromParent(); group?.userData.dispose?.();
      }
      this.groups.delete(item.id);
      this.looseGroups.delete(this.parts[i]);
      this.decor.forgetPiece(item.id);
    });
    if (!previous) {
      for (const item of items) this.decor.forgetPiece(item.id);
    }
    this.board.items = structuredClone(items);
    this.board.items.forEach((item, i) => {
      if (kept.has(item.id)) return;
      const part = this.parts[i], group = restore(item.snapshot);
      group.userData.boardId = item.id;
      group.userData.handheld = item.foldRecipe?.design === 'umbrella';
      this.groups.set(item.id, group); this.scene.add(group);
      const loose = restore(item.snapshot); loose.userData.boardId = item.id; loose.rotation.z = -item.tilt * Math.PI / 180; loose.updateMatrixWorld(true);
      this.looseGroups.set(part, loose);
      this.bounds.set(part, new THREE.Box3().setFromObject(loose, true));
      this.scene.add(loose); this.groups.forEach(g => { g.visible = false; }); this.decor.root.visible = false;
      this.renderer.render(this.scene, this.camera);
      const image = document.createElement('canvas'); this.copy(image); this.loose.set(part, image);
      loose.removeFromParent();
    });
    this.decor.root.visible = true;
  }
  private copy(canvas: HTMLCanvasElement) {
    canvas.width = this.halfWidth * 400; canvas.height = this.halfHeight * 400;
    canvas.getContext('2d')!.drawImage(this.renderer.domElement, 0, 0);
  }
  update(worn: Record<Part, boolean>, pins = false) {
    if (pins !== this.pins) { this.pins = pins; this.key = ''; }
    this.board.appearance!.pins = pins ? 'brass' : 'none';
    const key = this.parts.map(p => +worn[p]).join(''); if (key === this.key) return;
    this.key = key; this.worn = { ...worn };
    const items = this.board.items.filter((_, i) => worn[this.parts[i]]);
    const active = new Map<string, THREE.Group>();
    const placed: { box: THREE.Box3; top: number }[] = [];
    this.board.items.forEach((item, i) => {
      const g = this.groups.get(item.id)!; g.visible = worn[this.parts[i]];
      g.position.set(item.x, item.y, 0); g.rotation.z = -item.tilt * Math.PI / 180; g.updateMatrixWorld(true);
      if (!g.visible) return;
      // The same complete-capture stacking as the pinboard, including the
      // skirt above the top's hem. Arbitrary z increments can let folds poke
      // through one another even when their drawing order looks correct.
      const box = new THREE.Box3().setFromObject(g, true);
      let base = -.1;
      for (const p of placed) if (p.box.min.x < box.max.x && box.min.x < p.box.max.x
        && p.box.min.y < box.max.y && box.min.y < p.box.max.y) base = Math.max(base, p.top + .025);
      g.position.z = base - box.min.z;
      placed.push({ box, top: base + box.max.z - box.min.z });
      g.updateMatrixWorld(true); active.set(item.id, g);
    });
    this.decor.sync({ ...this.board, items }, active, 4.8, 5.6, true);
    const outer = this.outerLayer;
    if (outer && worn[outer]) {
      // Name the configured garment, so a wardrobe with several outer layers fits the right one.
      const index = this.parts.indexOf(outer), pair = this.decor.wornPanels.outerLayer(this.board.items[index].id), doll = this.decor.guideInfo('one')!;
      if (pair) {
        const fit = pair.uprightPosition(doll.pose.x, doll.pose.y + PAPER_FIGURE_NECK.y * doll.baseScale * doll.pose.scale);
        Object.assign(this.board.items[index], fit); pair.garment.position.x = fit.x; pair.garment.position.y = fit.y;
        pair.garment.updateMatrixWorld(true);
        this.decor.sync({ ...this.board, items }, active, 4.8, 5.6, true);
      }
    }
    this.scene.updateMatrixWorld(true); this.renderer.render(this.scene, this.camera); this.copy(this.canvas);
    this.renders++;
  }
  /** Painted bounds of the current dressed card in board units: hair, hands,
   * shoes and every worn garment as actually drawn, including resized and
   * refolded captures. Faint antialiasing below alpha 24 is ignored. */
  silhouette(): Area {
    if (this.measured?.renders === this.renders) return this.measured.box;
    const { width, height } = this.canvas;
    const data = this.canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height).data;
    let minX = width, maxX = -1, minY = height, maxY = -1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 24) {
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    // 200 canvas pixels per board unit, with a wardrobe-specific capture extent.
    const box = { minX: minX / 200 - this.halfWidth, maxX: (maxX + 1) / 200 - this.halfWidth, minY: this.halfHeight - (maxY + 1) / 200, maxY: this.halfHeight - minY / 200 };
    this.measured = { renders: this.renders, box };
    return box;
  }
  /** Crown and sole of the bare cut-card doll, measured once from her render. */
  figure() {
    if (!this.bare) {
      const pins = this.pins, worn = this.worn;
      this.update(Object.fromEntries(this.parts.map(p => [p, false])), pins);
      const box = this.silhouette(); this.bare = { crown: box.maxY, sole: box.minY };
      this.key = ''; this.update(worn, pins);
    }
    return this.bare;
  }
  pick(x: number, y: number): Part | 'doll' | undefined {
    this.ray.set(new THREE.Vector3(x, y, 12), new THREE.Vector3(0, 0, -1));
    const hits = this.ray.intersectObjects([...this.groups.values()].filter(g => g.visible), true)
      .filter(hit => hit.object instanceof THREE.Mesh);
    const back = this.decor.visibleBackAt(this.ray);
    if (back) hits.push(back);
    hits.sort((a, b) => a.distance - b.distance);
    if (hits[0]) {
      let o = hits[0].object;
      while (o.parent && !o.userData.boardId) o = o.parent;
      const index = this.board.items.findIndex(i => i.id === o.userData.boardId);
      if (index >= 0) return this.parts[index];
    }
    if (this.decor.guideAt(x, y)) return 'doll';
  }
  pickLoose(part: Part, x: number, y: number) {
    this.ray.set(new THREE.Vector3(x, y, 12), new THREE.Vector3(0, 0, -1));
    return this.ray.intersectObject(this.looseGroups.get(part)!, true).some(h => h.object instanceof THREE.Mesh);
  }
  /** Canonical garment centres, unchanged when the entire outfit travels. */
  centre(part: Part) {
    const item = this.board.items[this.parts.indexOf(part)]; return { x: item.x, y: item.y };
  }
}
