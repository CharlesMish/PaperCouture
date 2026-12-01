import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { takenBy } from '../src/board/carry';
import { BOARD_FORMATS, BOARD_MARGIN } from '../src/board/layout';
import { BoardState, FrozenPiece, GuideId, MAX_PIECES, MAX_SAVE_LENGTH, parseBoard } from '../src/board/model';
import { BoardDecor } from '../src/board/presentation';
import { PAPERS } from '../src/papers';
import { sameStart, suggestedStarts } from '../src/papers/startingPoints';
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
  assert.equal(scene.title, recipe.title); assert.equal(scene.story, recipe.story); assert.equal(scene.hint, recipe.hint); assert.ok(scene.hint.length > 20);
  const sides = Object.keys(recipe.dolls) as GuideId[];
  assert.ok(sides.join() === 'one' || sides.join() === 'left,right', 'One doll, or two friends');
  assert.ok(text.length < MAX_SAVE_LENGTH / 2, 'A scene leaves room to add to it');
  const board: BoardState = parseBoard(text, paperIds), a = board.appearance!;
  assert.equal(JSON.stringify(board), text, 'Nothing in the file is ignored when it is read');
  assert.equal(board.format, recipe.board.format); assert.equal(board.selected, null);
  assert.ok(board.items.length === recipe.pieces.length && board.items.length < MAX_PIECES, 'Room is left to pin more');
  assert.deepEqual([a.surface, a.pins, a.lighting, a.guide, a.guideStyle, a.guideInPhoto], [recipe.board.surface, recipe.board.pins, recipe.board.lighting, sides.length === 1 ? 'one' : 'two', 'paper', true]);
  assert.deepEqual(Object.keys(a.guideTransforms!).sort(), [...sides].sort()); assert.deepEqual(Object.keys(a.figures!).sort(), [...sides].sort());
  for (const side of sides) {
    const doll = recipe.dolls[side];
    assert.deepEqual(a.guideTransforms![side], { x: doll.x, y: doll.y, scale: 1 });
    assert.deepEqual(a.figures![side], { hair: doll.hair, head: doll.head, left: doll.left, right: doll.right });
  }
  // Scenery, if the recipe has any, is pinned where the recipe says. It is not a pinned piece, so no doll can take it.
  assert.deepEqual((a.scenery ?? []).map(({ kind, x, y }) => ({ kind, x, y })), (recipe.scenery ?? []).map(({ kind, x, y }: { kind: string; x: number; y: number }) => ({ kind, x, y })));
  const used = new Set(board.items.flatMap(item => item.snapshot.materials.flatMap(m => m.paper ? [m.paper.id] : [])));
  assert.deepEqual([...used].sort(), [...new Set<string>(recipe.pieces.flatMap((p: { paper: string; fold: string }) =>
    new URLSearchParams(p.fold).get('design') === 'umbrella' ? [p.paper, 'slate-grain'] : [p.paper]))].sort(), 'Each piece is in its recipe paper');

  const { width, height } = BOARD_FORMATS[board.format!];
  const groups = new Map<string, THREE.Group>(), named = new Map<string, string>();
  const decor = new BoardDecor();
  decor.sync(board, groups, width, height, false);
  board.items.forEach((item, index) => {
    const group = shape(item.snapshot); group.userData.handheld = item.foldRecipe?.design === 'umbrella';
    group.position.set(item.x, item.y, 0); group.rotation.z = -item.tilt * Math.PI / 180; group.updateMatrixWorld(true);
    groups.set(item.id, group); named.set(item.id, recipe.pieces[index].name);
    assert.equal(item.id, `${recipe.id}:${recipe.pieces[index].name}`); assert.equal(item.paperSize?.sideCm, recipe.pieces[index].square);
    assert.equal(item.tilt, recipe.pieces[index].tilt ?? 0, 'A piece keeps its authored tilt');
    // A named print placement is the paper's own suggestion for that design, on every face of the piece.
    const placement = recipe.pieces[index].placement as string | undefined;
    if (placement) {
      const design = new URLSearchParams(recipe.pieces[index].fold).get('design')!, start = suggestedStarts(recipe.pieces[index].paper, design).find(s => s.name === placement);
      assert.ok(start, `${recipe.pieces[index].paper} suggests “${placement}” for the ${design}`);
      const printed = item.snapshot.materials.flatMap(m => m.paper ? [m.paper] : []); assert.ok(printed.length > 0);
      for (const paper of printed) assert.ok(sameStart({ turns: paper.turns, x: paper.position.x, y: paper.position.y }, start!), `${named.get(item.id)} carries “${placement}”`);
    }
    const box = new THREE.Box3().setFromObject(group, true);
    assert.ok(box.min.x >= -width / 2 + BOARD_MARGIN - 1e-6 && box.max.x <= width / 2 - BOARD_MARGIN + 1e-6 && box.min.y >= -height / 2 + BOARD_MARGIN - 1e-6 && box.max.y <= height / 2 - BOARD_MARGIN + 1e-6, `${named.get(item.id)} is on the board`);
    const { on, hand, laid, grip, x = 0, y = 0 } = recipe.pieces[index] as {
      on?: GuideId; hand?: number; grip?: boolean; laid?: { x: number; y?: number }; x?: number; y?: number;
    };
    if (on) {
      const anchor = hand === undefined ? recipe.dolls[on] : decor.guideHands(on)[hand];
      const centre = box.getCenter(new THREE.Vector3());
      if (grip) {
        const part = [...item.snapshot.parts].reverse().find(p => p.kind === 'mesh' && item.snapshot.materials[p.material].paper?.id === 'slate-grain');
        assert(part, 'The umbrella has its handle');
        centre.set(0, -.4, 0).applyMatrix4(new THREE.Matrix4().fromArray(part.matrix)).applyMatrix4(group.matrixWorld);
      }
      assert.ok(Math.abs(centre.x - (laid?.x ?? anchor.x + x)) < 1e-6, `${named.get(item.id)} has its centre or grip where the recipe puts it`);
      assert.ok(Math.abs(centre.y - (laid?.y ?? anchor.y + y)) < 1e-6, `${named.get(item.id)} is at the height the recipe gives`);
    }
  });
  const taken = (state: BoardState, side: GuideId) => { decor.sync(state, groups, width, height, false); return takenBy(decor, side, groups).map(t => named.get(t.id) + (t.held ? ' (held)' : '')).sort(); };
  type Piece = { name: string; on?: string; hand?: number; between?: string[]; laid?: { x: number; y?: number } };
  const expected = (side: string, holding: boolean) => recipe.pieces.flatMap((p: Piece) => {
    if (p.laid) return [];
    if (p.on === side) return [p.hand === undefined ? p.name : p.name + ' (held)'];
    return holding && p.between?.includes(side) ? [p.name + ' (held)'] : [];
  }).sort();
  // As it opens: each wears her own, what is between two friends is in both their hands, and what is laid out is nobody's.
  for (const side of sides) assert.deepEqual(taken(board, side), expected(side, true), `${side} doll as the scene opens`);
  // Either can go home with it. She steps away; her friend lets go and keeps her own clothes.
  for (const [side, other, step] of (sides.length === 2 ? [['left', 'right', -.36], ['right', 'left', .36]] : []) as ['left' | 'right', 'left' | 'right', number][]) {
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
  if (scene.id === 'before-the-recital') recital(board, recipe, decor, groups, width, height, named);
  if (scene.id === 'the-first-plum-blossom') plumBlossom(board, recipe, decor, groups, width, height, named);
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
console.log(`Scenes: ${checked} shipped board${checked === 1 ? '' : 's'} read under the saved board's rules, match their recipes, open with each doll wearing and holding exactly what her recipe gives her, and two friends can each step away with what is between them.`);

/**
 * Before the Recital, as Charlie asked for it: the gown on, the coat laid out to her
 * right, one small ticket in the cork above the spare outfit, and three looks to try:
 * the gown, the coat over the gown, and the coat alone. In each she carries exactly
 * what she is dressed in.
 */
function recital(board: BoardState, recipe: any, decor: BoardDecor, groups: Map<string, THREE.Group>, width: number, height: number, named: Map<string, string>) {
  const id = (name: string) => [...named].find(([, n]) => n === name)![0], gown = groups.get(id('gown'))!, coat = groups.get(id('coat'))!;
  const box = (object: THREE.Object3D) => new THREE.Box3().setFromObject(object, true);
  const wears = () => { decor.sync(board, groups, width, height, false); return takenBy(decor, 'one', groups).map(t => named.get(t.id) + (t.held ? ' (held)' : '')).sort(); };
  const move = (group: THREE.Group, x: number) => { group.position.x += x - (box(group).min.x + box(group).max.x) / 2; group.updateMatrixWorld(true); };
  const doll = recipe.dolls.one, laid = recipe.pieces.find((p: { name: string }) => p.name === 'coat').laid.x as number;
  decor.sync(board, groups, width, height, false); decor.root.updateMatrixWorld(true);

  // The coat is laid out to her right, clear of her, and the ticket is in the cork above it.
  const figure = decor.guideInfo('one')!.object, hands = decor.guideHands('one');
  const reach = Math.max(...hands.map(hand => hand.x + hand.radius)), coatBox = box(coat);
  assert.ok(coatBox.min.x > reach + .1, 'The spare outfit lies to her right, clear of her hand');
  const tickets = board.appearance!.scenery!.filter(piece => piece.kind === 'ticket'); assert.equal(tickets.length, 1, 'One ticket');
  const ticket = box(decor.sceneryInfo(tickets[0].id)!.object);
  assert.ok(ticket.min.y > coatBox.max.y + .1 && ticket.min.y < coatBox.max.y + .6, 'The ticket is in the cork above the spare outfit');
  assert.ok(ticket.min.x > coatBox.min.x && ticket.max.x < coatBox.max.x, 'The ticket is over the spare outfit, not beside it');
  assert.ok(ticket.max.x - ticket.min.x < 1 && ticket.max.y - ticket.min.y < .5, 'It is a small ticket');
  assert.ok(!ticket.intersectsBox(box(figure).expandByScalar(.1)), 'The ticket is clear of the doll');
  assert.deepEqual([board.appearance!.figures!.one!.left, board.appearance!.figures!.one!.right], [22, 22], 'The pose from the photographs');

  // Whatever she wears, some of her card shows, so she can always be picked up: her head, and both hands.
  const showing = () => { decor.sync(board, groups, width, height, false);
    const free = (x: number, y: number) => ![...groups.values()].some(piece => decor.paperOver(x, y, piece)) && decor.guideAt(x, y) === 'one';
    const info = decor.guideInfo('one')!, scale = info.baseScale * info.pose.scale;
    assert.ok(free(info.pose.x, info.pose.y + 1.36 * scale), 'Her head shows'); for (const hand of decor.guideHands('one')) assert.ok(free(hand.x, hand.y), 'A hand shows'); };

  // Look one, as it opens: the gown.
  assert.deepEqual(wears(), ['gown']); showing();
  // Look two: the coat on over the gown. The coat was pinned second, so it lies on top, and the gown's hem still shows below it to be picked up by.
  move(coat, doll.x); assert.deepEqual(wears(), ['coat', 'gown']); showing();
  const gownBox = box(gown), worn = box(coat); let hem = 0;
  for (let y = gownBox.min.y + .02; y < worn.min.y - .02; y += .03) for (let x = gownBox.min.x; x < gownBox.max.x; x += .03) if (decor.paperOver(x, y, gown) && !decor.paperOver(x, y, coat)) hem++;
  assert.ok(worn.min.y - gownBox.min.y > .25 && hem > 150, `The gown's hem shows ${(worn.min.y - gownBox.min.y).toFixed(2)} below the coat`);
  assert.ok(board.items.findIndex(item => item.id === id('gown')) < board.items.findIndex(item => item.id === id('coat')), 'The gown is pinned first, so the coat goes on over it');
  // Look three: the gown taken off and laid where the coat was. The coat alone.
  move(gown, laid); assert.deepEqual(wears(), ['coat']); showing();
  assert.ok(box(gown).min.x > Math.max(...decor.guideHands('one').map(hand => hand.x + hand.radius)) + .1 && box(gown).max.x <= width / 2 - BOARD_MARGIN, 'The gown has room beside her too');
  // And back as it opened.
  move(gown, doll.x); move(coat, laid); assert.deepEqual(wears(), ['gown']);
  console.log(`Before the Recital: the coat lies ${(coatBox.min.x - reach).toFixed(2)} clear of her hand with the ticket ${(ticket.min.y - coatBox.max.y).toFixed(2)} above it; in the gown, the coat over the gown, and the coat alone she carries exactly what she wears, and her head and both hands always show.`);
}

/**
 * The First Plum Blossom, as Charlie and Astra settled it: one flower at her hip, the
 * top tucked into the skirt, the matching capelet laid beside her to try, and one bare
 * twig. Whatever she puts on, the twig stays bare and stays put.
 */
function plumBlossom(board: BoardState, recipe: any, decor: BoardDecor, groups: Map<string, THREE.Group>, width: number, height: number, named: Map<string, string>) {
  const id = (name: string) => [...named].find(([, n]) => n === name)![0], top = groups.get(id('top'))!, skirt = groups.get(id('skirt'))!, capelet = groups.get(id('capelet'))!;
  const box = (object: THREE.Object3D) => new THREE.Box3().setFromObject(object, true);
  const wears = () => { decor.sync(board, groups, width, height, false); return takenBy(decor, 'one', groups).map(t => named.get(t.id) + (t.held ? ' (held)' : '')).sort(); };
  const move = (group: THREE.Group, x: number) => { group.position.x += x - (box(group).min.x + box(group).max.x) / 2; group.updateMatrixWorld(true); };
  const doll = recipe.dolls.one, laid = recipe.pieces.find((p: { name: string }) => p.name === 'capelet').laid.x as number;
  decor.sync(board, groups, width, height, false); decor.root.updateMatrixWorld(true);

  // Tucked: the top is pinned first, so the skirt's waistband lies over its hem; the capelet is pinned last, so it goes on over both.
  const order = ['top', 'skirt', 'capelet'].map(name => board.items.findIndex(item => item.id === id(name)));
  assert.deepEqual(order, [0, 1, 2], 'Top, then skirt, then capelet');
  const topBox = box(top), skirtBox = box(skirt);
  assert.ok(topBox.min.y < skirtBox.max.y - .2, 'The top reaches below the waistband, so there is something to tuck');
  // The scene has one skirt, and it is the one with the blossom at her hip. (The placements themselves are checked for every scene above.)
  assert.equal(recipe.pieces.filter((p: { fold: string }) => p.fold.includes('design=skirt')).length, 1);
  assert.equal(recipe.pieces.find((p: { name: string }) => p.name === 'skirt').placement, 'Blossom on the wrap');

  // One bare twig beside her, on the other side from the capelet, standing where her sandals stand.
  const scenery = board.appearance!.scenery!; assert.deepEqual(scenery.map(piece => piece.kind), ['twig'], 'One twig and nothing else: no blossom is pinned to the board');
  const twig = decor.sceneryInfo(scenery[0].id)!.object, twigBox = box(twig), figure = decor.guideInfo('one')!.object;
  assert.ok(twig.children.every(child => child.name === 'twig') && twig.children.length === 6, 'The twig is a stem and five shoots, and nothing else');
  const soles = Math.min(...figure.children.filter(child => child.name === 'foot').map(foot => box(foot).min.y));
  assert.ok(Math.abs(twigBox.min.y - soles) < .05, `The twig stands on her ground (${twigBox.min.y.toFixed(2)} against ${soles.toFixed(2)})`);
  assert.ok(twigBox.max.x < skirtBox.min.x - .1 && box(capelet).min.x > skirtBox.max.x + .1, 'The twig is on one side of her and the capelet on the other, each clear of her skirt');
  assert.ok(twigBox.max.y - twigBox.min.y > 2 && twigBox.max.y < box(figure).max.y, 'It is a twig about her height, not a tree');

  const showing = () => { decor.sync(board, groups, width, height, false);
    const free = (x: number, y: number) => ![...groups.values()].some(piece => decor.paperOver(x, y, piece)) && decor.guideAt(x, y) === 'one';
    const info = decor.guideInfo('one')!, scale = info.baseScale * info.pose.scale;
    assert.ok(free(info.pose.x, info.pose.y + 1.36 * scale), 'Her head shows'); for (const hand of decor.guideHands('one')) assert.ok(free(hand.x, hand.y), 'A hand shows'); };
  const reach = Math.max(...decor.guideHands('one').map(hand => hand.x + hand.radius));
  // As it opens: the top and the skirt. The capelet beside her is not hers yet.
  assert.deepEqual(wears(), ['skirt', 'top']); showing(); assert.ok(box(capelet).min.x > reach + .1, 'The capelet lies clear of her hand');
  // The capelet on: she wears all three. It sits above the skirt's wrap, so it cannot cover the flower at her hip.
  move(capelet, doll.x); assert.deepEqual(wears(), ['capelet', 'skirt', 'top']); showing();
  const on = box(capelet); assert.ok(on.min.y > skirtBox.max.y - .12, 'The capelet ends at her waist, above the skirt');
  // Its place among the scenery never changes: the twig is where it was pinned, and bare.
  const at = decor.sceneryInfo(scenery[0].id)!; assert.deepEqual({ x: at.x, y: at.y }, { x: scenery[0].x, y: scenery[0].y });
  move(capelet, laid); assert.deepEqual(wears(), ['skirt', 'top']);
  console.log(`The First Plum Blossom: top tucked under the skirt, capelet ${(box(capelet).min.x - reach).toFixed(2)} clear of her hand, one bare twig ${(skirtBox.min.x - twigBox.max.x).toFixed(2)} from her skirt on her own ground; with and without the capelet she carries exactly what she wears.`);
}
