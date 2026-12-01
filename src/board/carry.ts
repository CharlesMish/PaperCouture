import * as THREE from 'three';
import type { GuideId } from './model';
import type { BoardDecor } from './presentation';

/** One piece a doll takes with her. `held` marks a piece that is only in her hand, not on her. */
export interface Taken { id: string; box: THREE.Box3; held: boolean }

const shared = (a: THREE.Box3, b: THREE.Box3) =>
  Math.max(0, Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x)) * Math.max(0, Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y));

/**
 * What a paper doll takes with her when she is picked up.
 *
 * Worn: the piece's middle is on her body, or half of it is. If two dolls could
 * wear it, the one with more of it does. A worn piece is never taken by a hand.
 *
 * Held: nobody wears it, and its paper (not its bounding box) lies over one of
 * her hands. A piece in both dolls' hands goes with whichever doll is picked
 * up, which is how one hands it to the other.
 *
 * Decided at pick-up from where things are, so nothing is saved and a piece is
 * hers only while it is on her. `pieces` must already be placed on the board.
 */
export function takenBy(decor: BoardDecor, id: GuideId, pieces: Iterable<[string, THREE.Object3D]>): Taken[] {
  const dolls = (['one', 'left', 'right'] as GuideId[]).filter(doll => decor.guideBody(doll));
  if (!dolls.includes(id)) return [];
  const taken: Taken[] = [];
  for (const [piece, group] of pieces) {
    const box = new THREE.Box3().setFromObject(group, true), area = (box.max.x - box.min.x) * (box.max.y - box.min.y);
    const cx = (box.min.x + box.max.x) / 2, cy = (box.min.y + box.max.y) / 2;
    const worn = (doll: GuideId) => {
      if (group.userData.handheld) return 0;
      const body = decor.guideBody(doll)!, on = shared(box, body);
      const centred = cx >= body.min.x && cx <= body.max.x && cy >= body.min.y && cy <= body.max.y;
      return centred || on >= area * .5 ? on : 0;
    };
    // The middle of the hand and four points toward its edge, so a piece need only touch it.
    const holds = (doll: GuideId) => decor.guideHands(doll).some(hand =>
      [[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].some(([ox, oy]) => decor.paperOver(hand.x + ox * hand.radius, hand.y + oy * hand.radius, group)));
    const mine = worn(id), wearers = dolls.filter(doll => worn(doll) > 0);
    const held = !wearers.length && holds(id);
    if (held || (mine > 0 && wearers.every(doll => worn(doll) <= mine))) taken.push({ id: piece, box, held });
  }
  return taken;
}
