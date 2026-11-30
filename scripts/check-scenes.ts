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
  checked++;
}
console.log(`Scenes: ${checked} shipped board${checked === 1 ? '' : 's'} read under the saved board's rules, match their recipes, open with each doll in her own clothes and both holding what is between them, and let either step away with it.`);
