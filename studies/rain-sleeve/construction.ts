import * as THREE from 'three';
import { buildCampShirt } from '../../src/fold/campShirt';
import { buildTimeline, evaluateFrame } from '../../src/fold/timeline';
import type { Construction } from '../../src/fold/construction';
import { v2 } from '../../src/fold/geometry';
import { findPaper } from '../../src/papers';
import { makePaperTextures } from '../../src/render/textures';
import { SheetView } from '../../src/render/sheetView';
import { capture } from '../../src/board/snapshot';
import type { FrozenPiece, PaperRecipe } from '../../src/board/model';

/** The raised-sleeve candidate: the shipped camp shirt plus one valley fold of
 * the right sleeve only, made last, after the body is raised. The crease runs
 * from the cuff edge (outside the body) to the sleeve's upper edge just beside
 * the shoulder, so the sleeve tip turns forward and its reverse lines the edge
 * where a raised forearm leaves the sleeve. Model coordinates of the finished
 * shirt (x to the doll's right; a 20 cm reference square spans 2 units).
 * Study only: not part of the shared construction or any recipe. */
export const RAISED_SLEEVE_TURN = { a: v2(.613, .1557), b: v2(.5133, .5588), moving: v2(.7222, .2237) };

export function raisedSleeveShirt(): Construction {
  const shirt = buildCampShirt();
  return { ...shirt, name: 'Camp-collar shirt · raised right sleeve (study)', ops: [...shirt.ops, {
    kind: 'fold', id: 'shirt-sleeve-right-turn', title: 'Turn back the raised sleeve',
    hint: 'Fold the right sleeve tip forward, from its cuff edge to the shoulder. Only the sleeve moves; its reverse lines the opening.',
    folds: [{ name: 'shirt-sleeve-right-turn', ...RAISED_SLEEVE_TURN, sense: 'valley', only: 'shirt-sleeve-right' }],
  }] };
}

/** Fold a construction to its last frame and capture it the way the workshop
 * pins a garment: the same sheet renderer, textures, angle 0 and paper scale. */
export function captureFolded(construction: Construction, paper: PaperRecipe, sideCm: number): FrozenPiece {
  const textures = makePaperTextures(findPaper(paper.id), paper.turns, 1, paper.position);
  const front = new THREE.MeshStandardMaterial({ map: textures.front, roughness: .9 });
  const back = new THREE.MeshStandardMaterial({ map: textures.back, roughness: .9 });
  const sheet = new SheetView(front, back);
  const last = buildTimeline(construction.ops).ops.at(-1)!;
  sheet.setAnim(last); sheet.pose(evaluateFrame(last, 1));
  const snapshot = capture([sheet.group], 0, sideCm / 20);
  sheet.front.geometry.dispose(); front.dispose(); back.dispose(); textures.dispose();
  return snapshot;
}

/** Captures recentre on their own bounds. Keep the saved piece's placement by
 * reusing its part matrices: the folded geometry is in the same model frame. */
export function alignTo(saved: FrozenPiece, next: FrozenPiece): FrozenPiece {
  if (saved.parts.length !== next.parts.length) throw new Error('Different part structure');
  return { ...next, parts: next.parts.map((p, i) => ({ ...p, matrix: saved.parts[i].matrix.slice() })) };
}
