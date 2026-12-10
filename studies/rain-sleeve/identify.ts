import * as THREE from 'three';
import type { PaperDoll } from '../plum-stage/paperDoll';

/** Which paper is which in the shared stage's own render of the rain outfit,
 * with the doll's cut card split into its pieces: body, head, the two fixed
 * upper arms, their elbow discs and the turning forearms. Every mesh and seam
 * is drawn once in a flat colour for its owner, then the real materials are put
 * back, so the map lines up with the picture exactly. Nothing shared changes.
 * (The Plum fit study's map, `../plum-fit/identify.ts`, keeps the doll whole.) */
export const OWNERS = {
  'doll:body': '#8a8a8a', 'doll:head': '#3a3a3a', 'doll:foot': '#b0a898',
  'doll:upperArm': '#cc79a7', 'doll:elbow': '#f0e442', 'doll:forearm': '#e69f00',
  'shirt:front': '#0072b2', 'shirt:back': '#56b4e9', 'shirt:lining': '#6a3d9a',
  'skirt:front': '#009e73', 'skirt:back': '#93ddc4', 'skirt:lining': '#2f6b4f',
  'umbrella:front': '#d55e00', 'umbrella:back': '#f2a072', 'umbrella:lining': '#8a3b00',
  'boot:front': '#7a5c3a', 'boot:back': '#c4a27a', 'boot:lining': '#4d3a24',
} as const;
export type Owner = keyof typeof OWNERS;
interface Internals { scene: THREE.Scene; renderer: THREE.WebGLRenderer; camera: THREE.Camera }
/** Children of each cut-card figure, in the order `makePaperFigures` adds them. */
const FIGURE = ['head', 'body', 'body', 'body', 'upperArm', 'elbow', 'forearm', 'foot', 'upperArm', 'elbow', 'forearm', 'foot'] as const;

function dollPart(object: THREE.Object3D): Owner | undefined {
  let o: THREE.Object3D | null = object;
  while (o && o.parent) { if (o.parent.name === 'Paper figure') { const role = FIGURE[o.parent.children.indexOf(o)] ?? 'body'; return `doll:${role}` as Owner; } o = o.parent; }
}
/** `side` tells the viewer-right arm (+1) from the left; the map colours both alike. */
export function identify(paper: PaperDoll, parts: Record<string, string>) {
  const { scene, renderer, camera } = paper as unknown as Internals;
  const swapped: [THREE.Mesh | THREE.LineSegments, THREE.Material | THREE.Material[]][] = [];
  const made = new Map<string, THREE.Material>();
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.LineSegments)) return;
    let o: THREE.Object3D | null = object, part: string | undefined, backing = false;
    while (o) { if (o.name === 'Worn garment backing') backing = true; if (!part && o.userData.boardId) part = parts[o.userData.boardId]; o = o.parent; }
    const material = object.material as THREE.MeshStandardMaterial;
    const face = (material.map?.userData?.paperRecipe?.side as string | undefined) === 'back' ? 'back' : 'front';
    const group = part?.endsWith('Boot') ? 'boot' : part;
    const owner = (group ? `${group}:${backing ? 'lining' : face}` : dollPart(object) ?? 'doll:body') as Owner;
    if (!(owner in OWNERS)) return;
    const key = `${owner}|${material.side}|${object instanceof THREE.LineSegments}`;
    if (!made.has(key)) {
      const color = new THREE.Color(OWNERS[owner]);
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
  renderer.render(scene, camera);
  return map;
}
