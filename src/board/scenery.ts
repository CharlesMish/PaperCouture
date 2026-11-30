import * as THREE from 'three';
import type { SceneryKind } from './model';

/**
 * Scenery is cut card pinned behind the dolls: a crate, a stall, a string of
 * flags. Nothing here is folded. Each piece is built about its own middle in
 * board units and lies flat; later layers of one piece sit a hair above earlier
 * ones so they cover cleanly.
 */
type Point = [number, number];
export interface SceneryShape { minX: number; maxX: number; minY: number; maxY: number; pin: Point }

export const SCENERY_NAMES: Record<SceneryKind, string> = { crate: 'Crate', stall: 'Stall', bunting: 'Bunting', fish: 'Fish' };

/** Each piece's extent about its own middle, and where its pin goes. */
export const SCENERY_SHAPES: Record<SceneryKind, SceneryShape> = {
  crate: { minX: -.48, maxX: .48, minY: -.31, maxY: .52, pin: [0, .195] },
  stall: { minX: -1.45, maxX: 1.45, minY: -2.15, maxY: 1.75, pin: [0, 1.55] },
  bunting: { minX: -1.65, maxX: 1.65, minY: -.53, maxY: .01, pin: [0, -.2] },
  fish: { minX: -.27, maxX: .27, minY: -.11, maxY: .11, pin: [-.02, 0] },
};

const WOOD = '#7c5634', DARK_WOOD = '#5a3c24', RED = '#9c3a2e', CREAM = '#efe4cf', INDIGO = '#2c4a63', TEAL = '#3d6b68', CORD = '#3b2a1c';
const LAYER = .00012;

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
