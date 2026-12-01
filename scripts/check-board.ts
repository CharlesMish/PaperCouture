import assert from 'node:assert/strict';
import { GARMENTS } from '../src/fold/garments';
import { DEFAULT_OPTIONS, garmentDecisions, optionsFromParams, refoldPattern, selectOption } from '../src/fold/garmentOptions';
import { BOARD_KEY, BoardState, BoardStore, copyBoard, defaultAppearance, emptyBoard, MAX_PIECES, parseBoard } from '../src/board/model';

const paperIds = ['stripe-disc'];
const sample: BoardState = { ...emptyBoard(), selected: 'a', items: [{ id: 'a', title: 'A pinned piece', x: 0, y: 0, tilt: 0, snapshot: {
  geometries: [{ position: [0, 0, 0, 1, 0, 0, 0, 1, 0], uv: [0, 0, 1, 0, 0, 1] }],
  materials: [{ kind: 'paper', color: [1, 1, 1], side: 0, opacity: 1, transparent: false, depthWrite: true, vertexColors: false,
    paper: { id: 'stripe-disc', turns: 0, position: { x: 0, y: 0 }, side: 'front' } }],
  parts: [{ geometry: 0, material: 0, kind: 'mesh', matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }],
} }] };
assert.deepEqual(parseBoard(JSON.stringify(sample), paperIds), sample);
// Every refold choice round-trips through the same URL used by the table.
for (const {id} of GARMENTS) {
  const choices = [DEFAULT_OPTIONS, ...garmentDecisions(id).flatMap(d => d.choices.map(c => selectOption(DEFAULT_OPTIONS,d,c.id)))];
  for (const options of choices) {
    const pattern = refoldPattern(id, options);
    const board = copyBoard(sample), item = board.items[0];
    item.paperSize = id === 'umbrella' ? {sideCm:18,companionCm:[14.4]} : {sideCm:18}; item.foldRecipe = pattern;
    assert.deepEqual(parseBoard(JSON.stringify(board),paperIds),board);
    const loaded = optionsFromParams(new URLSearchParams(pattern));
    assert.deepEqual(refoldPattern(id,loaded),pattern);
  }
}
for (const companionCm of [undefined, [], [14], [14.4, 14.4]]) {
  const board = copyBoard(sample), item = board.items[0];
  item.paperSize = {sideCm:18, ...(companionCm ? {companionCm} : {})};
  item.foldRecipe = {design:'umbrella', umbrella:'closed'};
  assert.throws(() => parseBoard(JSON.stringify(board),paperIds),/Invalid umbrella handle square/);
}
for (const foldRecipe of [{design:'missing'}, {design:'coat-dress'}, {design:'coat-dress',coat:'wrong'}, {design:'camp-shirt',coat:'reverse'}]) {
  assert.throws(() => parseBoard(JSON.stringify({...sample,items:[{...sample.items[0],paperSize:{sideCm:18},foldRecipe}]}),paperIds),/Invalid refold pattern/);
}
// The early skirt/apron alias is admitted only at the read boundary. Geometry,
// print, placement, ids and pins stay exact, and loading alone never writes.
for (const design of ['skirt', 'apron'] as const) {
  const foldRecipe = refoldPattern(design, DEFAULT_OPTIONS);
  const canonical = {...sample, items:[{...sample.items[0], paperSize:{sideCm:18}, foldRecipe}]};
  const legacy = {...sample, items:[{...sample.items[0], paperSize:{sideCm:18}, refold:foldRecipe}]};
  let writes = 0;
  const stored = JSON.stringify(legacy);
  const legacyStore = new BoardStore(() => ({getItem:()=>stored,setItem:()=>{writes++;}}), paperIds);
  assert.deepEqual(legacyStore.load(), canonical);
  assert.equal(writes, 0);
  assert.throws(() => parseBoard(JSON.stringify({...sample,items:[{...legacy.items[0],foldRecipe}]}),paperIds), /Conflicting/);
}
const full: BoardState = { ...sample, items: Array.from({ length: MAX_PIECES }, (_, n) => ({ ...sample.items[0], id: `piece-${n}` })), selected: 'piece-0' };
assert.equal(MAX_PIECES, 12);
assert.deepEqual(parseBoard(JSON.stringify(full), paperIds), full);
assert.throws(() => parseBoard(JSON.stringify({ ...full, items: [...full.items, { ...sample.items[0], id: 'one-too-many' }] }), paperIds), /Unsupported board/);
assert.deepEqual(parseBoard(JSON.stringify({ ...full, format: 'roomy' }), paperIds), { ...full, format: 'roomy' });
const undo = copyBoard(sample); sample.items[0].x = .5;
assert.equal(undo.items[0].x, 0); assert.equal(undo.items[0].snapshot, sample.items[0].snapshot);
const finished = copyBoard(sample); finished.appearance = defaultAppearance(); finished.items[0].pin = { x: .2, y: .3 };
assert.deepEqual(parseBoard(JSON.stringify(finished), paperIds), finished);
const previous = copyBoard(finished); finished.appearance.surface = 'slate'; finished.items[0].pin.x = .7;
assert.equal(previous.appearance?.surface, 'natural'); assert.equal(previous.items[0].pin?.x, .2);
assert.equal(previous.items[0].snapshot, finished.items[0].snapshot);
const guided = copyBoard(finished);
guided.appearance!.guideTransforms = { one: { x: .2, y: -.3, scale: .75 }, right: { x: 1.1, y: .1, scale: 1.25 } };
const guideUndo = copyBoard(guided);
guided.appearance!.guideTransforms!.one!.x = .5;
assert.equal(guideUndo.appearance!.guideTransforms!.one!.x, .2);
assert.equal(guideUndo.items[0].snapshot, guided.items[0].snapshot);
for (const pins of ['white', 'black'] as const) {
  guided.appearance!.pins = pins;
  assert.deepEqual(parseBoard(JSON.stringify(guided), paperIds), guided);
}
for (const guideTransforms of [
  [], { unknown: { x: 0, y: 0, scale: 1 } }, { one: null },
  { one: { x: 0, y: 0, scale: 0 } }, { one: { x: 0, y: 0, scale: 1.51 } },
  { one: { x: '0', y: 0, scale: 1 } }, { one: { x: 0, y: null, scale: 1 } },
]) assert.throws(() => parseBoard(JSON.stringify({ ...guided, appearance: { ...guided.appearance, guideTransforms } }), paperIds));
for (const change of [
  (s: any) => { s.appearance.surface = ['natural']; },
  (s: any) => { s.appearance.pins = 'unrecognised'; },
  (s: any) => { s.appearance.guide = 2; },
  (s: any) => { s.appearance.lighting = 'infinite'; },
  (s: any) => { s.appearance.guideInPhoto = 'false'; },
  (s: any) => { s.items[0].pin.x = null; },
  (s: any) => { s.items[0].pin.y = 9; },
]) { const s = structuredClone(finished); change(s); assert.throws(() => parseBoard(JSON.stringify(s), paperIds)); }
for (const corrupt of [
  (s: any) => { s.version = 2; },
  (s: any) => { s.format = 'unknown'; },
  (s: any) => { s.format = ['roomy']; },
  (s: any) => { s.format = null; },
  (s: any) => { s.items = Array(MAX_PIECES + 1).fill(s.items[0]); },
  (s: any) => { s.selected = 'missing'; },
  (s: any) => { s.items[0].snapshot.geometries[0].position[0] = null; },
  (s: any) => { s.items[0].snapshot.geometries[0].uv = [1]; },
  (s: any) => { s.items[0].snapshot.materials[0].paper.id = 'missing-paper'; },
  (s: any) => { s.items[0].snapshot.parts[0].geometry = 4; },
  (s: any) => { s.items[0].snapshot.parts[0].matrix[15] = 0; },
]) {
  const s = structuredClone(sample); corrupt(s); assert.throws(() => parseBoard(JSON.stringify(s), paperIds));
}
const values = new Map([['legacy-unrelated', 'keep']]); let fail = false;
const storage = { getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { if (fail) throw new Error('Quota exceeded'); values.set(key, value); } };
const store = new BoardStore(() => storage, paperIds);
assert.deepEqual(store.load(), emptyBoard()); store.save(sample);
const saved = values.get(BOARD_KEY); fail = true;
assert.throws(() => store.save(emptyBoard())); assert.equal(values.get(BOARD_KEY), saved);
fail = false; store.save(undo); assert.deepEqual(new BoardStore(() => storage, paperIds).load(), undo);
assert.equal(values.get('legacy-unrelated'), 'keep');
// Compare-and-save protects another tab's newer retained work.
const other = new BoardStore(() => storage, paperIds); other.load(); store.save(sample);
assert.throws(() => other.save(emptyBoard()), /another tab/); assert.equal(values.get(BOARD_KEY), saved);
// Unsupported/damaged saves are not silently overwritten, including by Retry.
values.set(BOARD_KEY, '{broken'); const broken = new BoardStore(() => storage, paperIds);
assert.throws(() => broken.load()); assert.throws(() => broken.save(sample)); assert.equal(values.get(BOARD_KEY), '{broken');
// Temporarily denied storage can recover if no earlier board would be overwritten.
const retry = new BoardStore(() => { if (fail) throw new Error('Unavailable'); return storage; }, paperIds);
values.delete(BOARD_KEY); fail = true; assert.throws(() => retry.load()); fail = false; retry.save(sample);
assert.deepEqual(retry.load(), sample);
console.log('Board v1: round-trip, bounded validation, immutable Undo, missing legacy record, quota retry, unsupported-record preservation, unrelated storage, and cross-tab conflict pass.');
