import * as THREE from 'three';
import { DEFAULT_COAT_DRESS } from '../fold/coatDress';
import { WRAP_TOP_FOLDS } from '../fold/outfitCollection';
import { CAPELET_FOLDS } from '../fold/companionFolds';
import { SWING_COAT_FOLDS } from '../fold/swingCoat';
import type { BoardItem } from './model';

interface Neck { x: number; y: number; scale: number; wrapDepth: number; shirtDepth: number }
type Cut = 'shirt' | 'coat' | 'wrap' | 'capelet' | 'swing';

function cutOf(title: string): Cut | undefined {
  const design = title.split(' · ', 1)[0];
  if (design === 'Cross-wrap top') return 'wrap';
  if (design === 'Open-front capelet') return 'capelet';
  if (design === 'Camp-collar shirt') return 'shirt';
  if (design === 'Swing coat') return 'swing';
  if (design === 'Coat-dress' || design === 'Coat-dress, printed') return 'coat';
}

/** UVs on a frozen piece are always the coordinates of its original square.
 * Each triangle belongs to one already-folded facet. These are the central
 * backing and yoke of the coat, or the camp shirt's backing between gate folds.
 * The shirt's raised lower body and both sets of collar points stay in front. */
function isBacking(cut: Cut, x: number, y: number) {
  if (cut === 'shirt') return Math.abs(x) < .5 && y > -.21;
  if (cut === 'wrap' || cut === 'capelet' || cut === 'swing') {
    // The original middle panel runs between two sloping gate folds.
    // The folded-up hem also belongs behind the doll and her underlayers.
    const fold = cut === 'wrap' ? WRAP_TOP_FOLDS : cut === 'swing' ? SWING_COAT_FOLDS : CAPELET_FOLDS;
    const panelX = THREE.MathUtils.lerp(fold.panelAtBottom, fold.panelAtTop, (y + 1) / 2);
    return Math.abs(x) < panelX || y < fold.hem;
  }
  const { hinge, shoulder, flare } = DEFAULT_COAT_DRESS;
  return Math.abs(x) < hinge + Math.max(0, shoulder - y) * Math.tan(THREE.MathUtils.degToRad(flare));
}

function indexed(source: THREE.BufferGeometry, indices: number[]) {
  const geometry = source.clone();
  geometry.setIndex(indices);
  return geometry;
}

class PanelPair {
  readonly back = new THREE.Group();
  private readonly flat: THREE.BufferGeometry;
  private readonly face: THREE.BufferGeometry;
  private readonly lining: THREE.BufferGeometry;
  private readonly meshes: THREE.Mesh[];
  private readonly collar: THREE.Vector3;
  private worn = false;

  constructor(readonly garment: THREE.Group, readonly sheet: THREE.Mesh, readonly cut: Cut) {
    this.flat = sheet.geometry;
    this.meshes = garment.children.filter((part): part is THREE.Mesh => part instanceof THREE.Mesh && part.geometry === this.flat);
    const uv = this.flat.getAttribute('uv'), front: number[] = [], back: number[] = [];
    for (let i = 0; i < uv.count; i += 3) {
      const x = 2 * (uv.getX(i) + uv.getX(i+1) + uv.getX(i+2)) / 3 - 1;
      const y = 2 * (uv.getY(i) + uv.getY(i+1) + uv.getY(i+2)) / 3 - 1;
      (isBacking(cut, x, y) ? back : front).push(i, i+1, i+2);
    }
    this.face = indexed(this.flat, front);
    this.lining = indexed(this.flat, back);
    this.flat.computeBoundingBox();
    const b = this.flat.boundingBox!;
    this.collar = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, 0);
    for (const mesh of this.meshes) {
      const piece = mesh.clone(false); piece.geometry = this.lining;
      this.back.add(piece);
    }
    this.back.userData.boardId = garment.userData.boardId;
    this.back.name = 'Worn garment backing'; this.back.visible = false;
  }

  uprightPosition(neckX: number, neckY: number) {
    const offset = this.garment.worldToLocal(this.sheet.localToWorld(this.collar.clone()));
    return { x: neckX - offset.x, y: neckY - offset.y };
  }

  place(necks: readonly Neck[], index: number): boolean {
    const collar = this.sheet.localToWorld(this.collar.clone());
    let neck: Neck | undefined, nearest = Infinity;
    if (Math.abs(this.garment.rotation.z) <= Math.PI / 6) for (const n of necks) {
      const dx = (collar.x - n.x) / n.scale, dy = (collar.y - n.y) / n.scale;
      if (Math.abs(dx) > .16 || dy < -.08 || dy > .18) continue;
      const distance = dx * dx + dy * dy;
      if (distance < nearest) { nearest = distance; neck = n; }
    }
    const worn = !!neck;
    const changed = worn !== this.worn;
    if (changed) {
      for (const mesh of this.meshes) mesh.geometry = worn ? this.face : this.flat;
      this.worn = worn; this.back.visible = worn;
    }
    if (neck) {
      // An inner top keeps its lining over the torso and tucks beneath the
      // corresponding neck or chest tab. An outer layer wraps behind both.
      let z = -.14 + .00032 * index;
      if (this.cut === 'shirt') z = neck.shirtDepth;
      if (this.cut === 'wrap') z = neck.wrapDepth;
      this.back.position.set(this.garment.position.x, this.garment.position.y, z);
      this.back.rotation.copy(this.garment.rotation); this.back.scale.z = .001;
      this.back.updateMatrixWorld(true);
    }
    return changed;
  }

  dispose() {
    for (const mesh of this.meshes) mesh.geometry = this.flat;
    this.back.removeFromParent(); this.face.dispose(); this.lining.dispose();
  }
}

export class WornPanels {
  readonly root = new THREE.Group();
  private pairs = new Map<string, PanelPair>();

  sync(items: readonly BoardItem[], groups: Map<string, THREE.Group>, necks: readonly Neck[], anchors: Map<string, THREE.Vector3>) {
    for (const [id, pair] of this.pairs) if (groups.get(id) !== pair.garment) {
      pair.dispose(); this.pairs.delete(id); anchors.delete(id);
    }
    items.forEach((item, index) => {
      let pair = this.pairs.get(item.id);
      if (!pair && necks.length) {
        const cut = cutOf(item.title), garment = groups.get(item.id), sheet = garment?.children[0];
        if (!cut || !garment || !(sheet instanceof THREE.Mesh) || !sheet.geometry.getAttribute('uv')) return;
        pair = new PanelPair(garment, sheet, cut);
        this.pairs.set(item.id, pair); this.root.add(pair.back);
      }
      if (pair?.place(necks, index)) anchors.delete(item.id);
    });
  }

  outerLayer(selected: string | null) {
    const layers = [...this.pairs.values()].filter(pair => pair.cut === 'coat' || pair.cut === 'capelet' || pair.cut === 'swing');
    return layers.length === 1 ? layers[0] : layers.find(pair => pair.garment.userData.boardId === selected);
  }

  /** Paper visible through a gap in the card still belongs to the coat. */
  backAt(ray: THREE.Raycaster): THREE.Intersection | undefined {
    const visible = this.root.children.filter(part => part.visible);
    return ray.intersectObjects(visible, true)[0];
  }
}
