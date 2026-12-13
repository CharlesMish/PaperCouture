import * as THREE from 'three';
import { buildTimeline, evaluateFrame } from '../fold/timeline';
import type { Construction } from '../fold/construction';
import { findPaper } from '../papers';
import { makePaperTextures } from '../render/textures';
import { SheetView } from '../render/sheetView';
import { capture } from '../board/snapshot';
import type { FrozenPiece, PaperRecipe } from '../board/model';

/** Fold a construction to its last frame and capture it the way the workshop
 * pins a garment: the same sheet renderer, textures, angle 0 and paper scale. */
export function captureFolded(construction: Construction, paper: PaperRecipe, sideCm: number): FrozenPiece {
  const textures = makePaperTextures(findPaper(paper.id), paper.turns, 1, paper.position);
  const front = new THREE.MeshStandardMaterial({ map: textures.front, roughness: 0.9 });
  const back = new THREE.MeshStandardMaterial({ map: textures.back, roughness: 0.9 });
  const sheet = new SheetView(front, back);
  const last = buildTimeline(construction.ops).ops.at(-1)!;
  sheet.setAnim(last);
  sheet.pose(evaluateFrame(last, 1));
  const snapshot = capture([sheet.group], 0, sideCm / 20);
  sheet.front.geometry.dispose();
  front.dispose();
  back.dispose();
  textures.dispose();
  return snapshot;
}
