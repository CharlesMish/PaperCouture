import assert from 'node:assert/strict';
import * as THREE from 'three';
import { disposeDecor } from '../src/board/decor';
import { BOARD_MARGIN } from '../src/board/layout';
import { BoardState, copyBoard, defaultAppearance, emptyBoard, isArrangement, MAX_SCENERY, parseBoard, SCENERY_KINDS, SceneryPiece } from '../src/board/model';
import { BoardDecor } from '../src/board/presentation';
import { FRONT_SCENERY, makeScenery, SCENERY_NAMES, SCENERY_SHAPES, SCENERY_WORDS, TICKET_WORDS } from '../src/board/scenery';

// Scenery is cut card pinned behind the dolls (a drift stands in front of them). It must fit both boards, lie
// under the guide and every paper piece (the drift over them), stay in the photograph, and stay where
// it is pinned. It is not one of the board's pinned pieces, so the rule that
// decides what a doll carries never sees it.

// The ticket is named for what it is, and what it says is available as words made from the words that are drawn.
assert.equal(SCENERY_NAMES.ticket, 'Recital ticket');
assert.equal(SCENERY_WORDS.ticket, 'Evening recital. Admit one.');
assert.deepEqual(SCENERY_WORDS.ticket!.split('. ').map(part => part.replace(/\.$/, '')), [...TICKET_WORDS]);
for (const kind of SCENERY_KINDS) assert.ok(SCENERY_NAMES[kind].length > 0);

// What counts as someone's arrangement, and so is never replaced without asking.
const fresh = emptyBoard();
assert.equal(isArrangement(fresh), false);
assert.equal(isArrangement({ ...fresh, appearance: defaultAppearance() }), false, 'A chosen surface alone is not an arrangement');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), guide: 'one' } }), false, 'An untouched outline guide is not an arrangement');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), guide: 'one', guideTransforms: { one: { x: .2, y: 0, scale: 1 } } } }), true, 'A guide someone moved is');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), guide: 'two', guideStyle: 'paper' } }), true, 'Paper dolls are, with no clothes on them');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), guide: 'two', guideStyle: 'paper', figures: { left: { head: 10, right: 60 } } } }), true, 'Posed dolls are, with no clothes on them');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), guide: 'none', guideStyle: 'paper', figures: { left: { head: 10 } } } }), false, 'Dolls switched off are not on the board');
assert.equal(isArrangement({ ...fresh, appearance: { ...defaultAppearance(), scenery: [{ id: 'a', kind: 'crate', x: 0, y: 0 }] } }), true, 'Pinned scenery is');

let placements = 0;
for (const kind of SCENERY_KINDS) {
  const object = makeScenery(kind), shape = SCENERY_SHAPES[kind], box = new THREE.Box3().setFromObject(object, true);
  // The stated extent is the real one, so fitting and picking agree with what is drawn.
  assert.ok(box.min.x >= shape.minX - 1e-6 && box.max.x <= shape.maxX + 1e-6 && box.min.y >= shape.minY - 1e-6 && box.max.y <= shape.maxY + 1e-6, `${kind} is inside its stated extent`);
  assert.ok(box.max.x - box.min.x > (shape.maxX - shape.minX) * .9 && box.max.y - box.min.y > (shape.maxY - shape.minY) * .9, `${kind} fills its stated extent`);
  assert.ok(shape.pin[0] >= shape.minX && shape.pin[0] <= shape.maxX && shape.pin[1] >= shape.minY && shape.pin[1] <= shape.maxY);
  // Thin enough to sit, with seven more pieces over it, under the guide at -0.135.
  assert.ok(box.min.z >= 0 && box.max.z < .001);
  disposeDecor(object);
}

for (const [width, height] of [[3.6, 4.2], [4.8, 5.6]]) {
  const decor = new BoardDecor(), groups = new Map<string, THREE.Group>();
  for (const kind of SCENERY_KINDS) {
    const shape = SCENERY_SHAPES[kind];
    assert.ok(shape.maxX - shape.minX <= width - 2 * BOARD_MARGIN && shape.maxY - shape.minY <= height - 2 * BOARD_MARGIN, `${kind} fits the ${width} board`);
    for (const x of [-4, 0, 4]) for (const y of [-4, 0, 4]) {
      const scenery: SceneryPiece[] = [{ id: 'one', kind, x, y }];
      const state: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), pins: 'brass', guide: 'two', guideStyle: 'paper', scenery } };
      const saved = JSON.stringify(state);
      decor.sync(state, groups, width, height, false);
      assert.equal(JSON.stringify(state), saved, 'Fitting must not rewrite where scenery is saved');
      const at = decor.sceneryInfo('one')!;
      assert.deepEqual({ x: at.x, y: at.y }, decor.constrainScenery(kind, x, y));
      assert.ok(at.x + shape.minX >= -width / 2 + BOARD_MARGIN - 1e-9 && at.x + shape.maxX <= width / 2 - BOARD_MARGIN + 1e-9
        && at.y + shape.minY >= -height / 2 + BOARD_MARGIN - 1e-9 && at.y + shape.maxY <= height / 2 - BOARD_MARGIN + 1e-9, `${kind} stays on the board`);
      const world = new THREE.Box3().setFromObject(at.object, true);
      if (FRONT_SCENERY.has(kind)) {
        // Snow in front stands over the guide, and is found before anything it covers, only where its card is.
        assert.ok(world.min.z > -.135 + .03, `${kind} stands in front of the guide`);
        assert.equal(decor.frontSceneryAt(at.x + shape.pin[0], at.y + shape.pin[1]), 'one', 'It is found where its pin is');
        assert.equal(decor.sceneryAt(at.x + shape.pin[0], at.y + shape.pin[1]), undefined, 'It is not mistaken for scenery behind');
      } else {
        assert.ok(world.max.z < -.135 && world.min.z > -.15, 'Scenery lies above the board and under the guide');
        assert.ok(at.pin && new THREE.Box3().setFromObject(at.pin, true).max.z < -.135, 'Its pin stays under the guide too');
        assert.equal(decor.sceneryAt(at.x + shape.pin[0], at.y + shape.pin[1]), 'one', 'It is found where its pin is');
        assert.equal(decor.frontSceneryAt(at.x + shape.pin[0], at.y + shape.pin[1]), undefined);
      }
      // It is part of the picture: the photograph keeps it even when the guide is left out.
      state.appearance!.guideInPhoto = false;
      decor.sync(state, groups, width, height, true);
      assert.ok(at.object.visible && at.object.parent === decor.root);
      placements++;
    }
  }
  // A drift stays in front of the clothes wherever they are stacked, and a touch
  // just past its edge belongs to what shows there.
  {
    const stack = new Map<string, THREE.Group>();
    for (let i = 0; i < 6; i++) {
      const sheet = new THREE.Group(), card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
      card.position.z = .03; sheet.add(card); sheet.position.set(0, -2 + height / 8, -.1 + i * .06); sheet.updateMatrixWorld(true); stack.set(`s${i}`, sheet);
    }
    const state: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), pins: 'brass', scenery: [{ id: 'field', kind: 'snowfield', x: 0, y: -height / 2 + .9 }, { id: 'drift', kind: 'drift', x: 0, y: -height / 2 + .5 }] } };
    decor.sync(state, stack, width, height, false);
    const drift = decor.sceneryInfo('drift')!, field = decor.sceneryInfo('field')!, paperTop = Math.max(...[...stack.values()].map(g => new THREE.Box3().setFromObject(g).max.z));
    assert.ok(new THREE.Box3().setFromObject(drift.object, true).min.z > paperTop + .05, 'The drift clears the highest paper');
    assert.ok(new THREE.Box3().setFromObject(drift.pin!, true).min.z > paperTop, 'and so does its pin');
    assert.ok(new THREE.Box3().setFromObject(field.object, true).max.z < -.135, 'The snowfield stays behind');
    const crest = Math.max(...[-.5, -.2, .1, .4].map(x => { let y = drift.y; while (decor.frontSceneryAt(drift.x + x, y + .005)) y += .005; return y; }));
    assert.ok(crest > drift.y && crest < drift.y + SCENERY_SHAPES.drift.maxY + 1e-9);
    assert.equal(decor.frontSceneryAt(drift.x, drift.y + SCENERY_SHAPES.drift.maxY + .02), undefined, 'Just above the drift is not the drift');
    assert.equal(decor.sceneryAt(drift.x, drift.y), 'field', 'Behind-scenery search passes over it to the snow beneath');
    state.appearance!.scenery = []; decor.sync(state, stack, width, height, false);
  }
  // Eight pieces, the last pinned on top; removing one takes its card and pin off the board.
  const scenery: SceneryPiece[] = Array.from({ length: MAX_SCENERY }, (_, index) => ({ id: `p${index}`, kind: 'crate' as const, x: 0, y: 0 }));
  const state: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), pins: 'red', guide: 'two', guideStyle: 'paper', scenery } };
  decor.sync(state, groups, width, height, false);
  assert.equal(decor.sceneryAt(0, 0), `p${MAX_SCENERY - 1}`);
  const top = decor.sceneryInfo(`p${MAX_SCENERY - 1}`)!, topBox = new THREE.Box3().setFromObject(top.object, true);
  assert.ok(topBox.max.z < -.135, 'Eight deep, scenery is still under the guide');
  assert.ok(new THREE.Box3().setFromObject(top.pin!, true).max.z < -.135);
  state.appearance!.scenery = scenery.slice(0, 2);
  decor.sync(state, groups, width, height, false);
  assert.equal(decor.sceneryInfo('p5'), undefined); assert.equal(top.object.parent, null); assert.equal(decor.sceneryAt(0, 0), 'p1');
  // No pins chosen, no pins on scenery.
  state.appearance!.pins = 'none'; decor.sync(state, groups, width, height, false);
  assert.equal(decor.sceneryInfo('p1')!.pin, undefined);
  disposeDecor(decor.root);
}

// Stored boards.
const base: BoardState = { ...emptyBoard(), appearance: { ...defaultAppearance(), scenery: [{ id: 'a', kind: 'crate', x: -.2, y: -1.5 }, { id: 'b', kind: 'bunting', x: 0, y: 2 }] } };
assert.deepEqual(parseBoard(JSON.stringify(base), ['plain']), base);
const copy = copyBoard(base); copy.appearance!.scenery![0].x = 1;
assert.equal(base.appearance!.scenery![0].x, -.2, 'Undo states do not share scenery');
assert.ok(!/scenery/.test(JSON.stringify(copyBoard({ ...emptyBoard(), appearance: defaultAppearance() }))), 'A board without scenery gains no field');
let rejected = 0;
for (const change of [
  (a: any) => { a.scenery = {}; },
  (a: any) => { a.scenery = Array.from({ length: MAX_SCENERY + 1 }, (_, i) => ({ id: `p${i}`, kind: 'fish', x: 0, y: 0 })); },
  (a: any) => { a.scenery[0].kind = 'lamp'; },
  (a: any) => { a.scenery[0].id = ''; },
  (a: any) => { a.scenery[1].id = 'a'; },
  (a: any) => { a.scenery[0].x = 5; },
  (a: any) => { a.scenery[0].y = '1'; },
  (a: any) => { a.scenery[0].scale = 2; },
  (a: any) => { a.scenery[0] = null; },
]) {
  const changed = JSON.parse(JSON.stringify(base)); change(changed.appearance);
  assert.throws(() => parseBoard(JSON.stringify(changed), ['plain'])); rejected++;
}
console.log(`Scenery: ${SCENERY_KINDS.length} kinds match their stated extents; ${placements} constrained placements stay on both boards, behind the guide (the drift in front of the highest paper), findable and in the photograph; eight deep still clears the guide; ${rejected} malformed records are rejected; posed dolls with no clothes count as an arrangement.`);
