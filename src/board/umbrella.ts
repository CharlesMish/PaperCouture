import * as THREE from 'three';
import { buildUmbrellaCanopy, buildUmbrellaHandle, type UmbrellaState } from '../fold/umbrella';
import { buildTimeline, evaluateFrame } from '../fold/timeline';
import type { Construction } from '../fold/construction';
import { findPaper } from '../papers';
import { makePaperTextures } from '../render/textures';
import { SheetView } from '../render/sheetView';
import { capture } from './snapshot';
import type { BoardItem, FrozenPiece, PaperRecipe } from './model';

export const UMBRELLA_HANDLE_RATIO = .8;
const HANDLE_PAPER = 'slate-grain';
// Preserve the grip in already-saved umbrellas when their construction changes.
const HANDLE_GRIP = new THREE.Vector3(0, -.4, 0);

function finishedSheet(construction: Construction, paper: PaperRecipe) {
  const textures = makePaperTextures(findPaper(paper.id), paper.turns, 1, paper.position);
  const front = new THREE.MeshStandardMaterial({ map: textures.front, roughness: .9 });
  const back = new THREE.MeshStandardMaterial({ map: textures.back, roughness: .9 });
  const sheet = new SheetView(front, back);
  const last = buildTimeline(construction.ops).ops.at(-1)!;
  sheet.setAnim(last); sheet.pose(evaluateFrame(last, 1));
  sheet.group.userData.dispose = () => {
    sheet.front.geometry.dispose(); front.dispose(); back.dispose(); textures.dispose();
  };
  return sheet.group;
}

/** The second square is folded to a strip and hooked. Assembly is a placement
 * of the handle behind the canopy; the two sheets have no locking joint. */
export function makeUmbrellaHandle(): THREE.Group {
  const handle = finishedSheet(buildUmbrellaHandle(), { id: HANDLE_PAPER, turns: 0, position: {x:0,y:0}, side:'front' });
  handle.scale.setScalar(UMBRELLA_HANDLE_RATIO);
  handle.position.set(0, -.8, -.07);
  return handle;
}

export function placeUmbrellaCanopy(canopy: THREE.Object3D, state: UmbrellaState) {
  canopy.position.y = state === 'closed' ? .1 : 0;
}

/** Both arrangements are captures of actual folded sheets at the same scale. */
export function captureUmbrella(paper: PaperRecipe, sideCm: number, state: UmbrellaState): { snapshot: FrozenPiece; grip: {x:number;y:number} } {
  const canopy = finishedSheet(buildUmbrellaCanopy(state), paper);
  placeUmbrellaCanopy(canopy, state);
  const handle = makeUmbrellaHandle();
  const snapshot = capture([canopy, handle], 0, sideCm / 20);
  const grip = gripFromSnapshot(snapshot)!;
  canopy.userData.dispose(); handle.userData.dispose();
  return { snapshot, grip };
}

function gripFromSnapshot(snapshot: FrozenPiece) {
  // The handle is the final paper sheet in the capture. Its baked matrix also
  // includes paper-size changes, so a resized umbrella keeps the same grip.
  const part = [...snapshot.parts].reverse().find(part => part.kind === 'mesh' && snapshot.materials[part.material].paper?.id === HANDLE_PAPER);
  if (!part) return;
  const p = HANDLE_GRIP.clone().applyMatrix4(new THREE.Matrix4().fromArray(part.matrix));
  return { x: p.x, y: p.y };
}

export function umbrellaGrip(item: BoardItem): {x:number;y:number} | undefined {
  return item.foldRecipe?.design === 'umbrella' ? gripFromSnapshot(item.snapshot) : undefined;
}
