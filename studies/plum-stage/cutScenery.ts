import * as THREE from 'three';
import { makeScenery, SCENERY_SHAPES } from '../../src/board/scenery';
import type { SceneryKind } from '../../src/board/model';
/** Capture the established cut-paper scenery, not redrawn approximations. */
export function captureScenery(kinds: SceneryKind[]) {
  const cards = new Map<string, { image: HTMLCanvasElement; alpha: Uint8ClampedArray; width: number; height: number }>();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#fff6ea', '#8f877a', 1.65));
  const light = new THREE.DirectionalLight('#fff9ef', 1.6); light.position.set(-1, 1.4, 12); scene.add(light);
  for (const kind of kinds) {
    const b = SCENERY_SHAPES[kind], width = Math.ceil((b.maxX - b.minX) * 250), height = Math.ceil((b.maxY - b.minY) * 250);
    renderer.setSize(width, height);
    const camera = new THREE.OrthographicCamera(b.minX, b.maxX, b.maxY, b.minY, .1, 30); camera.position.z = 12;
    const group = makeScenery(kind); scene.add(group); renderer.render(scene, camera);
    const image = document.createElement('canvas'); image.width = width; image.height = height;
    const ctx = image.getContext('2d')!; ctx.drawImage(renderer.domElement, 0, 0);
    cards.set(kind, { image, width, height, alpha: ctx.getImageData(0, 0, width, height).data });
    scene.remove(group); group.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    for (const m of group.userData.materials as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); }
  }
  renderer.dispose(); renderer.forceContextLoss();
  return cards;
}
