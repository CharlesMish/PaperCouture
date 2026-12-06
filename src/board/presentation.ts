import * as THREE from 'three';
import { BoardState, GuideId, GuideTransform, SceneryKind, visibleSurface } from './model';
import { FRONT_SCENERY, makeScenery, SCENERY_SHAPES, SceneryShape } from './scenery';
import { makeFigureGuides, makePaperFigures, makePin, disposeDecor, figureGuideBounds, setFigureGuideStrokeScale, PAPER_FIGURE_BODY, PAPER_FIGURE_NECK } from './decor';
import { BOARD_MARGIN } from './layout';
import { WornPanels } from './wornPanels';

/** The lowest a front piece stands, above the guide with nothing on it, and how far it clears the highest paper and pin. */
const FRONT_Z = -.05, FRONT_CLEARANCE = .06;

interface GuideSlot {
  object: THREE.Object3D; baseX: number; baseScale: number; bounds: THREE.Box3;
  fitBounds: THREE.Box3; boundsScale: number;
  pose: GuideTransform; maxScale: number;
}

/** Presentation objects never enter captured geometry, garment bounds, or picking. */
export class BoardDecor {
  readonly root = new THREE.Group();
  readonly wornPanels = new WornPanels();
  constructor() { this.root.add(this.wornPanels.root); }
  private pins = new Map<string, THREE.Group>();
  private anchors = new Map<string, THREE.Vector3>();
  private bounds = new Map<string, THREE.Box3>();
  private pinStyle = 'none';
  private figurePins = new Map<GuideId, THREE.Group>();
  private figurePinStyle = 'none';
  private scenery = new Map<string, { kind: SceneryKind; object: THREE.Group; shape: SceneryShape; x: number; y: number; pin?: THREE.Group; pinStyle?: string }>();
  private guideKey = '';
  private guide?: THREE.Group;
  private guides = new Map<GuideId, GuideSlot>();
  private width = 3.6;
  private height = 4.2;
  private ray = new THREE.Raycaster();

  private hit(x: number, y: number, groups: THREE.Object3D[]) {
    this.ray.set(new THREE.Vector3(x, y, 8), new THREE.Vector3(0, 0, -1));
    return this.ray.intersectObjects(groups, true).find(h => h.object instanceof THREE.Mesh);
  }

  /** A refold or a size change can replace a capture without changing its ID. */
  forgetPiece(id: string) {
    this.anchors.delete(id); this.bounds.delete(id);
    const pin = this.pins.get(id);
    if (pin) { disposeDecor(pin); pin.removeFromParent(); this.pins.delete(id); }
  }

  guideInfo(id: GuideId) { return this.guides.get(id); }

  /** A rear panel can show past the doll, or between the shirt's collar tips.
   * Use the same actual card depths for picking that the photograph uses. */
  visibleBackAt(ray: THREE.Raycaster) {
    const back = this.wornPanels.backAt(ray);
    if (!back) return;
    const card = this.guide?.visible && ray.intersectObject(this.guide, true)[0];
    return !card || card.distance > back.distance ? back : undefined;
  }

  /** A pinned scenery piece as it stands on the board now. */
  sceneryInfo(id: string) { return this.scenery.get(id); }

  /** Keep a scenery piece wholly on the board; one too wide or tall for it is centred. */
  constrainScenery(kind: SceneryKind, x: number, y: number): { x: number; y: number } {
    const shape = SCENERY_SHAPES[kind];
    const fit = (value: number, low: number, high: number) => low > high ? (low + high) / 2 : Math.max(low, Math.min(high, value));
    return { x: fit(x, -this.width / 2 + BOARD_MARGIN - shape.minX, this.width / 2 - BOARD_MARGIN - shape.maxX),
      y: fit(y, -this.height / 2 + BOARD_MARGIN - shape.minY, this.height / 2 - BOARD_MARGIN - shape.maxY) };
  }

  /** The scenery piece whose card is at this board point, the last pinned first. Paper and dolls are the caller's to test before it. */
  sceneryAt(x: number, y: number): string | undefined {
    const reach = .05;
    for (const [id, slot] of [...this.scenery].reverse()) {
      if (FRONT_SCENERY.has(slot.kind)) continue;
      slot.object.updateMatrixWorld(true);
      // Cords and poles are thin, so a touch just beside one still finds it.
      if ([[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([ox, oy]) => this.hit(x + ox, y + oy, [slot.object]))) return id;
    }
  }

  /**
   * The piece standing in front of everything whose card is exactly at this board
   * point, the last pinned first. It covers what is behind it, so it is tested
   * before paper and dolls, and without the reach that helps find a thin cord:
   * a touch just beside the drift belongs to whatever shows there.
   */
  frontSceneryAt(x: number, y: number): string | undefined {
    for (const [id, slot] of [...this.scenery].reverse()) {
      if (!FRONT_SCENERY.has(slot.kind)) continue;
      slot.object.updateMatrixWorld(true);
      if (this.hit(x, y, [slot.object])) return id;
    }
  }

  /** True while the guide is cut card figures rather than the outline. */
  get paperFigures() { return !!this.guide?.userData.paper; }

  /** The paper figure whose visible card is at this board point, if any. Paper pieces are the caller's to test first. */
  guideAt(x: number, y: number): GuideId | undefined {
    if (!this.guide?.userData.paper || !this.guide.visible) return;
    this.ray.set(new THREE.Vector3(x, y, 8), new THREE.Vector3(0, 0, -1));
    // Where two figures overlap, the one standing nearer the pointer is meant.
    let found: GuideId | undefined, nearest = Infinity;
    for (const [id, slot] of this.guides) {
      slot.object.updateMatrixWorld(true);
      const distance = Math.abs(x - slot.pose.x);
      if (distance < nearest && this.ray.intersectObject(slot.object, true).length) { found = id; nearest = distance; }
    }
    return found;
  }

  /** Where a paper figure's hands are on the board, wherever her arms are turned. */
  guideHands(id: GuideId): { x: number; y: number; radius: number }[] {
    const slot = this.guides.get(id), hands = slot?.object.userData.hands as [number, number][] | undefined; if (!slot || !hands) return [];
    const scale = slot.baseScale * slot.pose.scale, radius = (slot.object.userData.handRadius as number) * scale;
    return hands.map(([x, y]) => ({ x: slot.pose.x + x * scale, y: slot.pose.y + y * scale, radius }));
  }

  /** Shoulders to hips, head to feet, where she stands now: a piece sitting here is worn. */
  guideBody(id: GuideId): THREE.Box3 | undefined {
    const slot = this.guides.get(id); if (!slot || !slot.object.userData.envelope) return;
    const scale = slot.baseScale * slot.pose.scale;
    return new THREE.Box3(new THREE.Vector3(slot.pose.x + PAPER_FIGURE_BODY.minX * scale, slot.pose.y + PAPER_FIGURE_BODY.minY * scale, 0),
      new THREE.Vector3(slot.pose.x + PAPER_FIGURE_BODY.maxX * scale, slot.pose.y + PAPER_FIGURE_BODY.maxY * scale, 0));
  }

  /** True when this pinned piece's own paper, not just its bounding box, lies over a point of the board. */
  paperOver(x: number, y: number, piece: THREE.Object3D): boolean {
    piece.updateMatrixWorld(true);
    return !!this.hit(x, y, [piece]);
  }

  /** The board area a figure stands in: head, body and feet at its present place and size. */
  guideRegion(id: GuideId): THREE.Box3 | undefined {
    const slot = this.guides.get(id); if (!slot) return;
    const offset = new THREE.Vector3(slot.pose.x, slot.pose.y, 0);
    return slot.fitBounds.clone().translate(offset);
  }

  constrainGuide(id: GuideId, pose: GuideTransform): GuideTransform {
    const slot = this.guides.get(id); if (!slot) return pose;
    const scale = THREE.MathUtils.clamp(pose.scale, .5, slot.maxScale);
    if (slot.boundsScale !== scale) {
      figureGuideBounds(slot.object, slot.baseScale, scale, slot.fitBounds);
      slot.boundsScale = scale;
    }
    const b = slot.fitBounds;
    return { scale,
      x: THREE.MathUtils.clamp(pose.x, -this.width/2 + BOARD_MARGIN - b.min.x, this.width/2 - BOARD_MARGIN - b.max.x),
      y: THREE.MathUtils.clamp(pose.y, -this.height/2 + BOARD_MARGIN - b.min.y, this.height/2 - BOARD_MARGIN - b.max.y) };
  }

  sync(state: BoardState, groups: Map<string, THREE.Group>, width: number, height: number, photograph: boolean) {
    this.width = width; this.height = height;
    const a = state.appearance, style = a?.pins ?? 'none';
    const paper = !!a && a.guide !== 'none' && a.guideStyle === 'paper';
    const ids: GuideId[] = a?.guide === 'one' ? ['one'] : ['left', 'right'];
    // Use light outlines on a dark backing. A paper figure is rebuilt when its hair or pose changes.
    const surface = visibleSurface(a);
    const ink = surface === 'slate' || (surface === 'original' && state.background === 'Slate') ? 'light' : 'dark';
    const guideKey = `${a?.guide ?? 'none'}:${ink}:${width}:${height}`
      + (paper ? `:paper:${JSON.stringify(ids.map(id => a.figures?.[id] ?? {}))}` : '');
    if (guideKey !== this.guideKey) {
      if (this.guide) { disposeDecor(this.guide); this.guide.removeFromParent(); this.guide = undefined; }
      this.guides.clear();
      this.guideKey = guideKey;
      if (a && a.guide !== 'none') {
        this.guide = paper ? makePaperFigures(a.guide === 'one' ? 1 : 2, width, height, ids.map(id => a.figures?.[id] ?? {}))
          : makeFigureGuides(a.guide === 'one' ? 1 : 2, width, height, ink);
        for (const [index, figure] of this.guide.children.entries()) {
          const id: GuideId = a.guide === 'one' ? 'one' : index === 0 ? 'left' : 'right';
          const bounds = figureGuideBounds(figure, figure.scale.x, 1, new THREE.Box3());
          const fitBounds = new THREE.Box3();
          // Width no longer scales with the centerline. Find the largest whole
          // percent using the compensated ribbon's real bounds, not old bounds*s.
          let low = 50, high = 150;
          while (low < high) {
            const percent = Math.ceil((low + high) / 2);
            figureGuideBounds(figure, figure.scale.x, percent/100, fitBounds);
            if (fitBounds.max.x-fitBounds.min.x <= width-2*BOARD_MARGIN && fitBounds.max.y-fitBounds.min.y <= height-2*BOARD_MARGIN) low = percent;
            else high = percent - 1;
          }
          this.guides.set(id, { object: figure, baseX: figure.position.x, baseScale: figure.scale.x, bounds,
            fitBounds: fitBounds.copy(bounds), boundsScale: 1,
            pose: { x: figure.position.x, y: 0, scale: 1 },
            maxScale: low/100 });
        }
        this.guide.position.z = -.135; this.root.add(this.guide);
      }
    }
    if (this.guide) this.guide.visible = !photograph || !!a?.guideInPhoto;
    for (const [id, slot] of this.guides) {
      // Saved choices remain intact when switching board formats; only the
      // visible reference is fitted. Restoring Roomy recovers the chosen pose.
      slot.pose = this.constrainGuide(id, a?.guideTransforms?.[id] ?? { x: slot.baseX, y: 0, scale: 1 });
      setFigureGuideStrokeScale(slot.object, slot.pose.scale);
      slot.object.position.set(slot.pose.x, slot.pose.y, 0);
      slot.object.scale.setScalar(slot.baseScale * slot.pose.scale);
    }
    const necks = paper && this.guide?.visible ? [...this.guides.values()].map(slot => {
      const scale = slot.baseScale * slot.pose.scale;
      return { x: slot.pose.x, y: slot.pose.y + PAPER_FIGURE_NECK.y * scale, scale,
        wrapDepth: this.guide!.position.z + (PAPER_FIGURE_NECK.bodyDepth + PAPER_FIGURE_NECK.chestDepth) / 2 * scale,
        shirtDepth: this.guide!.position.z + (PAPER_FIGURE_NECK.chestDepth + PAPER_FIGURE_NECK.neckDepth) / 2 * scale };
    }) : [];
    this.wornPanels.sync(state.items, groups, necks, this.anchors);
    // A paper figure is pinned to the board too: one pin at the crown of her head,
    // kept low so it never shows through paper laid over it.
    const figurePinStyle = paper && style !== 'none' && this.guide?.visible ? `${style}:${guideKey}` : 'none';
    if (figurePinStyle !== this.figurePinStyle) {
      for (const pin of this.figurePins.values()) { disposeDecor(pin); pin.removeFromParent(); }
      this.figurePins.clear(); this.figurePinStyle = figurePinStyle;
    }
    if (figurePinStyle !== 'none' && style !== 'none') for (const [id, slot] of this.guides) {
      let pin = this.figurePins.get(id);
      if (!pin) { pin = makePin(style, .034); pin.scale.z = .5; this.figurePins.set(id, pin); this.root.add(pin); }
      const [px, py] = slot.object.userData.pinPoint as [number, number], scale = slot.baseScale * slot.pose.scale;
      pin.position.set(slot.pose.x + px * scale, slot.pose.y + py * scale, -.135 + .0035 * scale);
      pin.visible = !this.hit(pin.position.x, pin.position.y, [...groups.values()]);
    }
    // Scenery: cut card behind the guide and every paper piece, in pinning order.
    // A front piece instead stands just clear of the highest paper and its pins,
    // wherever the clothes have been moved. It is part of the picture, so it stays in the photograph.
    const scenery = a?.scenery ?? [];
    let front = FRONT_Z;
    if (scenery.some(piece => FRONT_SCENERY.has(piece.kind))) for (const group of groups.values()) front = Math.max(front, new THREE.Box3().setFromObject(group).max.z + FRONT_CLEARANCE);
    for (const [id, slot] of this.scenery) if (!scenery.some(piece => piece.id === id && piece.kind === slot.kind)) {
      disposeDecor(slot.object); if (slot.pin) disposeDecor(slot.pin); this.scenery.delete(id);
    }
    scenery.forEach((piece, index) => {
      let slot = this.scenery.get(piece.id);
      if (!slot) {
        const object = makeScenery(piece.kind); this.root.add(object);
        slot = { kind: piece.kind, object, shape: SCENERY_SHAPES[piece.kind], x: 0, y: 0 }; this.scenery.set(piece.id, slot);
      }
      const at = this.constrainScenery(piece.kind, piece.x, piece.y);
      slot.x = at.x; slot.y = at.y; slot.object.position.set(at.x, at.y, (FRONT_SCENERY.has(piece.kind) ? front : -.1468) + index * .0006);
      if (slot.pin && slot.pinStyle !== style) { disposeDecor(slot.pin); slot.pin = undefined; }
      if (style !== 'none') {
        // Flattened so it stays under any doll standing in front of it.
        if (!slot.pin) { slot.pin = makePin(style, .03); slot.pin.scale.z = .1; slot.pinStyle = style; this.root.add(slot.pin); }
        slot.pin.position.set(at.x + slot.shape.pin[0], at.y + slot.shape.pin[1], slot.object.position.z + .0008);
      }
    });
    if (style !== this.pinStyle) {
      for (const pin of this.pins.values()) { disposeDecor(pin); pin.removeFromParent(); }
      this.pins.clear(); this.pinStyle = style;
    }
    for (const [id, pin] of this.pins) if (!groups.has(id)) {
      disposeDecor(pin); pin.removeFromParent(); this.pins.delete(id); this.anchors.delete(id);
    }
    // Remove cached anchors even when visible pins have been switched off.
    for (const id of this.anchors.keys()) if (!groups.has(id)) this.anchors.delete(id);
    for (const id of this.bounds.keys()) if (!groups.has(id)) this.bounds.delete(id);
    if (style === 'none') return;
    const all = [...groups.values()];
    for (const item of state.items) {
      const group = groups.get(item.id); if (!group) continue;
      let box = this.bounds.get(item.id);
      if (!box) {
        // Restored parts are direct children with frozen matrices. Use local
        // geometry so tilt, drag, style switches and reload select the same pin.
        box = new THREE.Box3();
        for (const child of group.children) if (child instanceof THREE.Mesh)
          box.union(new THREE.Box3().setFromBufferAttribute(child.geometry.getAttribute('position') as THREE.BufferAttribute).applyMatrix4(child.matrix));
        this.bounds.set(item.id, box);
      }
      let pin = this.pins.get(item.id);
      if (!pin) {
        pin = makePin(style, Math.min(.036, Math.max(.018, Math.min(box.max.x-box.min.x, box.max.y-box.min.y)*.07)));
        this.pins.set(item.id, pin); this.root.add(pin);
      }
      let anchor = item.pin ? new THREE.Vector3(item.pin.x, item.pin.y, 0) : this.anchors.get(item.id)?.clone();
      if (!anchor) {
        // Search actual facets near the upper edge; centre alone can be a neck/hole.
        for (const y of [.14, .24, .36, .5, .66, .8]) {
          for (const x of [.5, .38, .62, .25, .75, .12, .88]) {
            const candidate = group.localToWorld(new THREE.Vector3(THREE.MathUtils.lerp(box.min.x, box.max.x, x), THREE.MathUtils.lerp(box.max.y, box.min.y, y), 0));
            const hit = this.hit(candidate.x, candidate.y, [group]);
            if (hit) { anchor = group.worldToLocal(hit.point.clone()); this.anchors.set(item.id, anchor.clone()); break; }
          }
          if (anchor) break;
        }
      }
      pin.visible = false;
      if (!anchor) continue;
      const p = group.localToWorld(anchor.clone());
      const hit = this.hit(p.x, p.y, all) ?? this.visibleBackAt(this.ray);
      if (!hit) continue;
      let owner = hit.object;
      while (owner.parent && owner !== group && !owner.userData.boardId) owner = owner.parent;
      // A covered pin stays under the covering paper, rather than jumping forward.
      if (owner !== group && owner.userData.boardId !== item.id) continue;
      pin.position.copy(hit.point); pin.position.z += .002; pin.rotation.z = group.rotation.z;
      pin.visible = true;
    }
    this.root.updateMatrixWorld(true);
  }
}
