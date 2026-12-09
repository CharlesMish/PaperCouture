import * as THREE from 'three';
import type { PaperDoll } from '../plum-stage/paperDoll';

/** Which paper is which, pixel for pixel, in the shared stage's own render.
 *
 * Every mesh and seam in the doll's scene is temporarily drawn in one flat,
 * untone-mapped colour for its owner (doll, or a garment by board id) and the
 * face of the sheet it shows (front, or the reverse "back" of the paper). The
 * worn-panel backing (the lining a worn panel shows where it opens) gets its
 * own colour for each garment. The same renderer,
 * camera and pose draw it, then the real materials are put back, so the map
 * lines up exactly with the picture. Nothing in the shared stage changes. */
export const OWNERS = {
  doll: '#8a8a8a',
  'top:front': '#e69f00', 'top:back': '#f7d27a',
  'skirt:front': '#0072b2', 'skirt:back': '#86c5ee',
  'capelet:front': '#009e73', 'capelet:back': '#93ddc4',
  'top:lining': '#cc79a7', 'skirt:lining': '#6a3d9a', 'capelet:lining': '#d55e00',
} as const;
export type Owner = keyof typeof OWNERS;
interface Internals { scene: THREE.Scene; renderer: THREE.WebGLRenderer; camera: THREE.Camera }

export function identify(paper: PaperDoll, ids: Record<string, 'top' | 'skirt' | 'capelet'>) {
  const { scene, renderer, camera } = paper as unknown as Internals;
  const swapped: [THREE.Mesh | THREE.LineSegments, THREE.Material | THREE.Material[]][] = [];
  const made = new Map<string, THREE.Material>();
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
    let o: THREE.Object3D | null = object, part: string | undefined, backing = false;
    while (o) { if (o.name === 'Worn garment backing') backing = true; if (!part && o.userData.boardId) part = ids[o.userData.boardId]; o = o.parent; }
    const material = object.material as THREE.MeshStandardMaterial;
    const face = (material.map?.userData?.paperRecipe?.side as string | undefined) === 'back' ? 'back' : 'front';
    const owner = (!part ? 'doll' : `${part}:${backing ? 'lining' : face}`) as Owner;
    const key = `${owner}|${material.side}|${object instanceof THREE.LineSegments}`;
    if (!made.has(key)) {
      const color = new THREE.Color(OWNERS[owner]);
      // Seams are drawn a little darker so folds stay visible in the map.
      if (object instanceof THREE.LineSegments) made.set(key, new THREE.LineBasicMaterial({ color: color.clone().multiplyScalar(.55), toneMapped: false }));
      else made.set(key, new THREE.MeshBasicMaterial({ color, side: material.side, toneMapped: false, transparent: material.transparent, opacity: material.opacity, depthWrite: material.depthWrite }));
    }
    swapped.push([object, object.material]); object.material = made.get(key)!;
  });
  scene.updateMatrixWorld(true); renderer.render(scene, camera);
  const map = document.createElement('canvas'); map.width = renderer.domElement.width; map.height = renderer.domElement.height;
  map.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
  for (const [object, material] of swapped) object.material = material;
  made.forEach(m => m.dispose());
  // Restore the normal render on the renderer's canvas too.
  renderer.render(scene, camera);
  return map;
}

/** Nearest owner for each pixel of an identity map, ignoring pixels that are
 * nearly transparent. Antialiased edges fall to whichever colour is closest,
 * unless a `tolerance` (Euclidean distance in sRGB levels) is given: then an
 * edge pixel that matches no owner that closely is left unowned, for
 * measurements that must not guess. */
export function classify(map: HTMLCanvasElement, tolerance?: number) {
  const data = map.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, map.width, map.height).data;
  // Compare in the canvas's sRGB, as the renderer wrote it (Three.js keeps colours linear).
  const srgb = (c: THREE.Color) => { const t = { r: 0, g: 0, b: 0 }; c.getRGB(t, THREE.SRGBColorSpace); return [t.r * 255, t.g * 255, t.b * 255]; };
  const owners = Object.entries(OWNERS).map(([k, hex]) => [k as Owner, srgb(new THREE.Color(hex)), srgb(new THREE.Color(hex).multiplyScalar(.55))] as const);
  const out = new Array<Owner | null>(map.width * map.height).fill(null);
  for (let i = 0; i < out.length; i++) {
    if (data[i * 4 + 3] < 128) continue;
    let best: Owner | null = null, d = Infinity;
    for (const [k, plain, dark] of owners) for (const [R, G, B] of [plain, dark]) {
      const e = (data[i * 4] - R) ** 2 + (data[i * 4 + 1] - G) ** 2 + (data[i * 4 + 2] - B) ** 2; if (e < d) { d = e; best = k; }
    }
    out[i] = tolerance === undefined || d <= tolerance ** 2 ? best : null;
  }
  return out;
}

/** The waist read from a classified map of the doll canvas (200 px per board
 * unit, her centre at x = 480): the skirt's upper edge, the band's span and
 * centre in board units, and how much of the Oat top shows below that edge, in
 * cm² at her 1.75 m scale. */
export function waist(classes: (Owner | null)[], width: number) {
  const height = classes.length / width, at = (x: number, y: number) => classes[y * width + x];
  let band = -1;
  for (let y = 0; y < height && band < 0; y++) for (let x = 0; x < width; x++) if (at(x, y) === 'skirt:front') { band = y; break; }
  const owners = [...new Set(classes.filter(Boolean))].sort() as Owner[];
  if (band < 0) return { band: null, owners, topBelowCm2: 0 };
  const row = (y: number, k: Owner) => { const xs: number[] = []; for (let x = 0; x < width; x++) if (at(x, y) === k) xs.push(x); return xs; };
  const skirt = row(band + 2, 'skirt:front'), unit = (x: number) => (x - width / 2) / 200;
  let below = 0; for (let y = band + 2; y < height; y++) for (let x = 0; x < width; x++) if (at(x, y) === 'top:front') below++;
  const cm = 1.75 / 3.375 * 100 / 200;
  return { band: { y: (height / 2 - band) / 200, left: unit(skirt[0]), right: unit(skirt[skirt.length - 1]), centre: unit((skirt[0] + skirt[skirt.length - 1]) / 2) },
    owners, topBelowCm2: below * cm * cm };
}
