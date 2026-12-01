import assert from 'node:assert/strict';
import * as THREE from 'three';
import { disposeDecor, makePaperFigures, PAPER_FIGURE_BODY } from '../src/board/decor';
import { BOARD_MARGIN } from '../src/board/layout';
import { BoardState, copyBoard, defaultAppearance, emptyBoard, FIGURE_HAIR, FigureLook, GuideId, parseBoard } from '../src/board/model';
import { BoardDecor } from '../src/board/presentation';

// The cut card figure is a second style of the dressing guide. These checks hold
// it to the outline's promises: it fits both boards wherever it is put, a saved
// pose is never rewritten, and boards saved before it existed read as they did.
const looks: FigureLook[] = [{}, { hair: 'bun', head: 20, left: 170, right: 0 }, { hair: 'long', head: -20, left: 90, right: 150 }];
let meshes = 0, poses = 0;
for (const [width, height] of [[3.6, 4.2], [4.8, 5.6]]) for (const count of [1, 2] as const) for (const look of looks) {
  const figures = makePaperFigures(count, width, height, Array(count).fill(look));
  assert.equal(figures.children.length, count); assert.equal(figures.userData.paper, true);
  for (const figure of figures.children) {
    figure.updateMatrixWorld(true);
    const inverse = figure.matrixWorld.clone().invert(), e = figure.userData.envelope;
    for (const part of figure.children) {
      // A forearm may wave outside the envelope; nothing else may.
      const forearm = part instanceof THREE.Group && part.children.length === 1 && Math.abs(part.position.x) > .5 && part.position.y > 0;
      const box = new THREE.Box3().setFromObject(part, true).applyMatrix4(inverse);
      if (!forearm) assert.ok(box.min.x >= e.minX - 1e-9 && box.max.x <= e.maxX + 1e-9 && box.min.y >= e.minY - 1e-9 && box.max.y <= e.maxY + 1e-9,
        `${look.hair ?? 'bob'} part outside the envelope: ${JSON.stringify(box)}`);
      // Card lies above the cork and below every paper piece (paper rests at -0.10; the guide sits at -0.135).
      assert.ok(box.min.z >= 0 && box.max.z < .03);
      meshes++;
    }
    const hands = figure.userData.hands as [number, number][];
    assert.equal(hands.length, 2);
    assert.ok(hands[0][0] < 0 && hands[1][0] > 0, 'Left hand on the left, right hand on the right');
  }
  disposeDecor(figures);

  const decor = new BoardDecor(), groups = new Map<string, THREE.Group>();
  const ids: GuideId[] = count === 1 ? ['one'] : ['left', 'right'];
  const state: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), pins: 'brass', guide: count === 1 ? 'one' : 'two',
    guideStyle: 'paper', figures: Object.fromEntries(ids.map(id => [id, look])) } };
  for (const scale of [.5, 1, 1.29, 1.5]) for (const x of [-4, 0, 4]) for (const y of [-4, 0, 4]) {
    state.appearance!.guideTransforms = Object.fromEntries(ids.map(id => [id, { x, y, scale }]));
    const saved = JSON.stringify(state);
    decor.sync(state, groups, width, height, false);
    assert.equal(JSON.stringify(state), saved, 'Fitting must not rewrite the saved pose');
    assert.ok(decor.paperFigures);
    for (const id of ids) {
      const region = decor.guideRegion(id)!;
      assert.ok(region.min.x >= -width/2 + BOARD_MARGIN - 1e-10 && region.max.x <= width/2 - BOARD_MARGIN + 1e-10);
      assert.ok(region.min.y >= -height/2 + BOARD_MARGIN - 1e-10 && region.max.y <= height/2 - BOARD_MARGIN + 1e-10);
      // Her face is hers to be picked up by; a far corner of her own box is not.
      const info = decor.guideInfo(id)!, s = info.baseScale * info.pose.scale;
      // This loop gives both figures one place, so they stand on one another and either may answer.
      const picked = decor.guideAt(info.pose.x, info.pose.y + 1.36 * s);
      assert.ok(picked && ids.includes(picked));
      assert.equal(decor.guideAt(region.min.x + .01, region.max.y - .01), undefined);
      const body = decor.guideBody(id)!, hands = decor.guideHands(id);
      assert.equal(hands.length, 2); assert.ok(hands.every(hand => hand.radius > 0));
      // Ownership is independent of head tilt, hairstyle and movement margins.
      assert.ok(body.min.x > region.min.x && body.max.x < region.max.x);
      assert.equal(body.min.y, info.pose.y + PAPER_FIGURE_BODY.minY * s);
      assert.equal(body.max.y, info.pose.y + PAPER_FIGURE_BODY.maxY * s);
      // Measure the card itself, independently of the movement bounds.
      const actual = new THREE.Box3().setFromObject(info.object, true);
      if (y === 4) assert.ok(Math.abs(height / 2 - actual.max.y - BOARD_MARGIN) < 1e-8, 'Crown reaches the top margin');
      if (y === -4) assert.ok(Math.abs(actual.min.y + height / 2 - BOARD_MARGIN) < 1e-8, 'Sandals reach the bottom margin');
      poses++;
    }
  }
  // Standing apart where they begin, each answers for herself.
  delete state.appearance!.guideTransforms;
  decor.sync(state, groups, width, height, false);
  for (const id of ids) {
    const info = decor.guideInfo(id)!, s = info.baseScale * info.pose.scale;
    assert.equal(decor.guideAt(info.pose.x, info.pose.y + 1.36 * s), id);
  }
  // The same key and pose reuse the same card; a new pose rebuilds it.
  const first = decor.guideInfo(ids[0])!.object;
  decor.sync(state, groups, width, height, false);
  assert.equal(decor.guideInfo(ids[0])!.object, first);
  state.appearance!.figures = { ...state.appearance!.figures, [ids[0]]: { ...look, head: 3 } };
  decor.sync(state, groups, width, height, false);
  assert.notEqual(decor.guideInfo(ids[0])!.object, first);
  // In a photograph without the guide, she and her pin are both hidden.
  state.appearance!.guideInPhoto = false;
  decor.sync(state, groups, width, height, true);
  assert.equal(decor.root.children.filter(child => child.userData.decor === 'pin').length, 0);
  // Back to the outline: no card is left behind.
  delete state.appearance!.guideStyle;
  decor.sync(state, groups, width, height, false);
  assert.equal(decor.paperFigures, false); assert.equal(decor.guideAt(0, 0), undefined);
  disposeDecor(decor.root);
}

// Stored boards.
const paperIds = ['plain'];
const base: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), guide: 'two' } };
const before = JSON.stringify(base);
assert.deepEqual(parseBoard(before, paperIds), base);
assert.ok(!/guideStyle|figures/.test(JSON.stringify(copyBoard(base))), 'An earlier board gains nothing by being copied');
const paper: BoardState = JSON.parse(before);
paper.appearance!.guideStyle = 'paper';
paper.appearance!.figures = { left: { hair: 'bun', head: -12, left: 0, right: 170 }, right: {} };
assert.deepEqual(parseBoard(JSON.stringify(paper), paperIds), paper);
const copy = copyBoard(paper); copy.appearance!.figures!.left!.head = 5;
assert.equal(paper.appearance!.figures!.left!.head, -12, 'Undo states do not share a pose');
for (const hair of FIGURE_HAIR) { paper.appearance!.figures!.left!.hair = hair; parseBoard(JSON.stringify(paper), paperIds); }
let rejected = 0;
for (const change of [
  (a: any) => { a.guideStyle = 'cloth'; },
  (a: any) => { a.guideStyle = null; },
  (a: any) => { a.figures = []; },
  (a: any) => { a.figures = { middle: {} }; },
  (a: any) => { a.figures = { left: null }; },
  (a: any) => { a.figures = { left: { hair: 'curls' } }; },
  (a: any) => { a.figures = { left: { head: 21 } }; },
  (a: any) => { a.figures = { left: { head: '3' } }; },
  (a: any) => { a.figures = { left: { left: -1 } }; },
  (a: any) => { a.figures = { left: { right: 171 } }; },
  (a: any) => { a.figures = { left: { lean: 4 } }; },
]) {
  const changed = JSON.parse(JSON.stringify(paper)); change(changed.appearance);
  assert.throws(() => parseBoard(JSON.stringify(changed), paperIds)); rejected++;
}
console.log(`Paper figure: ${meshes} card parts fit their envelope across hair and pose; ${poses} constrained placements fit both boards and are picked up by the face only; ${rejected} malformed figure records are rejected; earlier boards read unchanged.`);
