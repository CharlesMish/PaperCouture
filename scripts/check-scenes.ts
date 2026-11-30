import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { takenBy } from '../src/board/carry';
import { BOARD_FORMATS, BOARD_MARGIN } from '../src/board/layout';
import { BoardState, FrozenPiece, MAX_PIECES, MAX_SAVE_LENGTH, parseBoard } from '../src/board/model';
import { BoardDecor } from '../src/board/presentation';
import { PAPERS } from '../src/papers';
import { SCENES } from '../src/scenes';

// A shipped scene is an ordinary saved board. These checks read the file a
// person will open, without a browser: it must parse under the saved board's own
// rules, match its recipe, and open on the moment the recipe describes, with
// each doll wearing her own clothes and both holding what is between them.
// `scripts/build-scene.cjs <id> --check` separately proves the file is what the
// recipe builds, through the app.

/** The piece's paper as plain shapes: enough to measure and to test what lies over a hand. */
function shape(snapshot: FrozenPiece): THREE.Group {
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const part of snapshot.parts) {
    if (part.kind !== 'mesh') continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(snapshot.geometries[part.geometry].position, 3));
    const mesh = new THREE.Mesh(geometry, material); mesh.matrix.fromArray(part.matrix); mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }
  return group;
}

const paperIds = PAPERS.map(paper => paper.id);
let checked = 0;
for (const scene of SCENES) {
  const recipe = JSON.parse(fs.readFileSync(new URL(`../src/scenes/${scene.id}.recipe.json`, import.meta.url), 'utf8'));
  const text = fs.readFileSync(new URL(`../src/scenes/${scene.id}.board.json`, import.meta.url), 'utf8');
  assert.equal(scene.title, recipe.title); assert.equal(scene.story, recipe.story);
  assert.ok(text.length < MAX_SAVE_LENGTH / 2, 'A scene leaves room to add to it');
  const board: BoardState = parseBoard(text, paperIds), a = board.appearance!;
  assert.equal(JSON.stringify(board), text, 'Nothing in the file is ignored when it is read');
  assert.equal(board.format, recipe.board.format); assert.equal(board.selected, null);
  assert.ok(board.items.length === recipe.pieces.length && board.items.length < MAX_PIECES, 'Room is left to pin more');
  assert.deepEqual([a.surface, a.pins, a.lighting, a.guide, a.guideStyle, a.guideInPhoto], [recipe.board.surface, recipe.board.pins, recipe.board.lighting, 'two', 'paper', true]);
  for (const side of ['left', 'right'] as const) {
    const doll = recipe.dolls[side];
    assert.deepEqual(a.guideTransforms![side], { x: doll.x, y: doll.y, scale: 1 });
    assert.deepEqual(a.figures![side], { hair: doll.hair, head: doll.head, left: doll.left, right: doll.right });
  }
  // Scenery, if the recipe has any, is pinned where the recipe says. It is not a pinned piece, so no doll can take it.
  assert.deepEqual((a.scenery ?? []).map(({ kind, x, y }) => ({ kind, x, y })), (recipe.scenery ?? []).map(({ kind, x, y }: { kind: string; x: number; y: number }) => ({ kind, x, y })));
  const used = new Set(board.items.flatMap(item => item.snapshot.materials.flatMap(m => m.paper ? [m.paper.id] : [])));
  assert.deepEqual([...used].sort(), [...new Set<string>(recipe.pieces.map((p: { paper: string }) => p.paper))].sort(), 'Each piece is in its recipe paper');

  const { width, height } = BOARD_FORMATS[board.format!];
  const groups = new Map<string, THREE.Group>(), named = new Map<string, string>();
  board.items.forEach((item, index) => {
    const group = shape(item.snapshot); group.position.set(item.x, item.y, 0); group.rotation.z = -item.tilt * Math.PI / 180; group.updateMatrixWorld(true);
    groups.set(item.id, group); named.set(item.id, recipe.pieces[index].name);
    assert.equal(item.id, `${recipe.id}:${recipe.pieces[index].name}`); assert.equal(item.paperSize?.sideCm, recipe.pieces[index].square);
    const box = new THREE.Box3().setFromObject(group, true);
    assert.ok(box.min.x >= -width / 2 + BOARD_MARGIN - 1e-6 && box.max.x <= width / 2 - BOARD_MARGIN + 1e-6 && box.min.y >= -height / 2 + BOARD_MARGIN - 1e-6 && box.max.y <= height / 2 - BOARD_MARGIN + 1e-6, `${named.get(item.id)} is on the board`);
    const on = recipe.pieces[index].on as 'left' | 'right' | undefined;
    if (on) assert.ok(Math.abs((box.min.x + box.max.x) / 2 - recipe.dolls[on].x) < 1e-6, `${named.get(item.id)} is centred on its doll`);
  });
  const decor = new BoardDecor();
  const taken = (state: BoardState, side: 'left' | 'right') => { decor.sync(state, groups, width, height, false); return takenBy(decor, side, groups).map(t => named.get(t.id) + (t.held ? ' (held)' : '')).sort(); };
  const expected = (side: string, holding: boolean) => [...recipe.pieces.filter((p: { on?: string }) => p.on === side).map((p: { name: string }) => p.name),
    ...(holding ? recipe.pieces.filter((p: { between?: string[] }) => p.between?.includes(side)).map((p: { name: string }) => `${p.name} (held)`) : [])].sort();
  // As it opens: each wears her own, and what is between them is in both their hands.
  for (const side of ['left', 'right'] as const) assert.deepEqual(taken(board, side), expected(side, true), `${side} doll as the scene opens`);
  // Either can go home with it. She steps away; her friend lets go and keeps her own clothes.
  for (const [side, other, step] of [['left', 'right', -.36], ['right', 'left', .36]] as const) {
    const away: BoardState = JSON.parse(text);
    decor.sync(board, groups, width, height, false);
    const moving = takenBy(decor, side, groups).map(t => t.id);
    away.appearance!.guideTransforms![side]!.x += step;
    for (const id of moving) groups.get(id)!.position.x += step;
    for (const group of groups.values()) group.updateMatrixWorld(true);
    // The whole doll, clothes included, has room on the board for that step.
    assert.ok(Math.abs(decor.constrainGuide(side, away.appearance!.guideTransforms![side]!).x - away.appearance!.guideTransforms![side]!.x) < 1e-9, 'There is room on the board to step away');
    for (const id of moving) { const box = new THREE.Box3().setFromObject(groups.get(id)!, true); assert.ok(box.min.x >= -width / 2 + BOARD_MARGIN - 1e-6 && box.max.x <= width / 2 - BOARD_MARGIN + 1e-6, `${named.get(id)} stays on the board when she steps away`); }
    assert.deepEqual(taken(away, side), expected(side, true), `${side} doll took it with her`);
    assert.deepEqual(taken(away, other), expected(other, false), `${other} doll let go and kept her clothes`);
    for (const id of moving) groups.get(id)!.position.x -= step;
    for (const group of groups.values()) group.updateMatrixWorld(true);
  }
  if (scene.id === 'fish-market-saturday') marketStall(board, decor, groups, width, height, named);
  checked++;
}

/**
 * The stall's place in Fish Market Saturday, as Charlie set it: its posts meet the
 * ground a little higher on the page than the sandals, the bun has cork between it
 * and the awning, both posts are clear of the shoes, and when the friend in the
 * fish shirt walks away with the clutch the post her outfit hid is left standing,
 * with the clutch she carries passing cleanly in front of it.
 * Measured from the card that is drawn, not from stated sizes.
 */
function marketStall(board: BoardState, decor: BoardDecor, groups: Map<string, THREE.Group>, width: number, height: number, named: Map<string, string>) {
  decor.sync(board, groups, width, height, false);
  const stall = board.appearance!.scenery!.find(piece => piece.kind === 'stall')!, object = decor.sceneryInfo(stall.id)!.object;
  decor.root.updateMatrixWorld(true);
  const boxes = (parent: THREE.Object3D, name: string) => parent.children.filter(child => child.name === name).map(child => new THREE.Box3().setFromObject(child, true));
  const posts = boxes(object, 'post').sort((a, b) => a.min.x - b.min.x), awning = object.children.filter(child => child.name === 'awning');
  const dolls = (['left', 'right'] as const).map(side => decor.guideInfo(side)!.object);
  const sandals = dolls.flatMap(doll => boxes(doll, 'foot')), head = dolls[0].children.find(child => child.name === 'head')!;
  assert.equal(posts.length, 2); assert.equal(sandals.length, 4); assert.equal(awning.length, 8);

  // 1. A little higher than the sandals: above their tops, by less than a third of a unit.
  const sandalTop = Math.max(...sandals.map(box => box.max.y));
  for (const post of posts) assert.ok(post.min.y > sandalTop + .05 && post.min.y < sandalTop + .3, `A post meets the ground at ${post.min.y.toFixed(3)}, the sandals reach ${sandalTop.toFixed(3)}`);

  // 2. Cork between the bun and the awning, all the way across her head.
  const ray = new THREE.Raycaster(), covered = (x: number, y: number, things: THREE.Object3D[]) => { ray.set(new THREE.Vector3(x, y, 8), new THREE.Vector3(0, 0, -1)); return ray.intersectObjects(things, true).length > 0; };
  const headBox = new THREE.Box3().setFromObject(head, true), awningBox = new THREE.Box3(); for (const stripe of awning) awningBox.expandByObject(stripe, true);
  assert.ok(awningBox.min.x < headBox.min.x && awningBox.max.x > headBox.max.x, 'Her whole head is beneath the awning');
  let room = Infinity;
  for (let x = headBox.min.x + .005; x < headBox.max.x; x += .01) {
    let top = -Infinity, under = Infinity;
    for (let y = headBox.max.y + .001; y > headBox.min.y; y -= .005) if (covered(x, y, [head])) { top = y; break; }
    for (let y = awningBox.min.y - .001; y < awningBox.max.y; y += .005) if (covered(x, y, awning)) { under = y; break; }
    if (top > -Infinity) room = Math.min(room, under - top);
  }
  assert.ok(room > .08 && room < .3, `The bun has ${room.toFixed(3)} of cork beneath the awning`);

  // 3. Both posts clear of every shoe.
  for (const post of posts) for (const sandal of sandals) assert.ok(!post.intersectsBox(sandal.clone().expandByScalar(.05)), 'A post is clear of the shoes');

  // 4. Her outfit hides the right post from the ground to her skirt's waist. She walks as far as the board lets her, and it is left standing in the open.
  const post = posts[1], x = (post.min.x + post.max.x) / 2;
  const hers = takenBy(decor, 'right', groups), wearing = hers.filter(taken => !taken.held).map(taken => groups.get(taken.id)!);
  const skirtTop = Math.max(...hers.filter(taken => named.get(taken.id) === 'skirt').map(taken => taken.box.max.y));
  const along: number[] = []; for (let y = post.min.y + .02; y < skirtTop - .02; y += .05) along.push(y);
  assert.ok(along.length > 20, 'A good length of post is behind her skirt');
  for (const y of along) for (const edge of [post.min.x + .005, x, post.max.x - .005]) assert.ok(wearing.some(piece => decor.paperOver(edge, y, piece)), `Her outfit hides the post at ${y.toFixed(2)}`);
  const step = Math.min(width / 2 - BOARD_MARGIN - decor.guideRegion('right')!.max.x, ...hers.map(taken => width / 2 - BOARD_MARGIN - taken.box.max.x));
  assert.ok(step > .3, 'She has room to walk away');
  const away: BoardState = JSON.parse(JSON.stringify(board)); away.appearance!.guideTransforms!.right!.x += step;
  for (const taken of hers) groups.get(taken.id)!.position.x += step;
  for (const group of groups.values()) group.updateMatrixWorld(true);
  decor.sync(away, groups, width, height, false);
  const at = decor.sceneryInfo(stall.id)!; assert.deepEqual({ x: at.x, y: at.y }, { x: stall.x, y: stall.y }, 'The stall did not move');
  // The clutch goes with her, so it passes in front of the post at the height of her hand. Everywhere else the post is in the open, foot included.
  const carried = hers.filter(taken => taken.held).map(taken => new THREE.Box3().setFromObject(groups.get(taken.id)!, true));
  assert.equal(carried.length, 1);
  let open = 0, sampled = 0;
  for (let y = post.min.y + .02; y < post.max.y - .6; y += .05) {
    const behindClutch = carried.some(box => y > box.min.y - .03 && y < box.max.y + .03);
    for (const edge of [post.min.x + .005, x, post.max.x - .005]) {
      assert.ok(!wearing.some(piece => decor.paperOver(edge, y, piece)), `Nothing she wears is over the post at ${y.toFixed(2)} once she has gone`);
      if (behindClutch) continue;
      assert.ok(![...groups.values()].some(piece => decor.paperOver(edge, y, piece)) && decor.guideAt(edge, y) === undefined, `The post stands in the open at ${y.toFixed(2)} once she has gone`);
      assert.ok(decor.sceneryAt(edge, y) !== undefined);
    }
    sampled++; if (!behindClutch) open++;
  }
  assert.ok(open > 40, 'Most of the post is in the open');
  // Where the clutch crosses it, the clutch covers the post's whole width: no sliver of post beside the bag.
  for (const box of carried) assert.ok(box.min.x < post.min.x - .015 && box.max.x > post.max.x + .015, 'The clutch she carries covers the post cleanly where it crosses');
  for (const taken of hers) groups.get(taken.id)!.position.x -= step;
  for (const group of groups.values()) group.updateMatrixWorld(true);
  console.log(`Fish Market Saturday's stall: posts meet the ground ${(posts[0].min.y - sandalTop).toFixed(2)} above the sandals' tops; ${room.toFixed(2)} of cork between the bun and the awning; both posts clear of the shoes; she can walk ${step.toFixed(2)} away, after which the post her skirt hid stands in the open at ${open} of ${sampled} sampled heights, the rest being behind the clutch she carries.`);
}
console.log(`Scenes: ${checked} shipped board${checked === 1 ? '' : 's'} read under the saved board's rules, match their recipes, open with each doll in her own clothes and both holding what is between them, and let either step away with it.`);
