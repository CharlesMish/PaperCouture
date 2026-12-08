import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  GATE, LANDING_HALF, PATH_HALF, gatePlacement, groundAt, metres, passRange, pxPerMetre, register, scaleAt, side, storedDoll, walkStep,
} from '../studies/gate/model';
import { UNIT } from '../studies/plum-stage/units';

// The garden gate study uses Diorama Lab's exported layers unchanged, on one
// scale and ground line with the rendered Plum doll. Browser behaviour is
// checked separately by scripts/check-gate-browser.cjs.
const dir = new URL('../studies/gate/sage-open-gate/', import.meta.url);
const back = readFileSync(new URL('garden-gate-background.svg', dir), 'utf8');
const front = readFileSync(new URL('garden-gate-foreground.svg', dir), 'utf8');
const provenance = readFileSync(new URL('PROVENANCE.md', dir), 'utf8');
for (const [name, text] of [['garden-gate-background.svg', back], ['garden-gate-foreground.svg', front]]) {
  const hash = createHash('sha256').update(text).digest('hex');
  assert.ok(provenance.includes(`${hash}  ${name}`), `${name} matches its recorded export (${hash})`);
}
assert.ok(provenance.includes('298c593f02fffd2cfe9db31158c020fa25db2e24'), 'provenance names the reviewed lab commit');

// Registration: one canvas, one print scale and one ground line for both layers.
const reg = register(back, front);
assert.equal(reg.craftScale, 12);
assert.equal(reg.groundY, 207.6667);
assert.ok(Math.abs(metres(reg, reg.openR - reg.openL) - 1.45) < 1e-4, 'the sage gate opens 1.45 m between posts');
assert.ok(Math.abs(metres(reg, reg.groundY - reg.clearTop) - 2.15) < 1e-4, 'and stands 2.15 m clear');
assert.ok(Math.abs(reg.centre - 131) < 1e-3, 'the lab centres its opening on its x = 0');
assert.throws(() => register(back, front.replace('data-ground-y="207.6667"', 'data-ground-y="200"')), /ground/);
assert.throws(() => register(back, front.replace('data-craft-scale="12"', 'data-craft-scale="10"')), /craftScale/);

// The rendered doll measured in the browser: crown and sole of the bare card.
// Her crown-to-sole height is the lab's 1.75 m module.
const fig = { crown: 1.6, sole: -1.775 };
for (const mode of ['stage', 'flat'] as const) {
  const at = gatePlacement(reg, fig, mode), ppm = pxPerMetre(fig, mode, GATE.depth);
  // A doll standing at the gate plane has the gate's scale and ground line.
  const dollHeight = (fig.crown - fig.sole) * UNIT * scaleAt(mode, GATE.depth);
  assert.ok(Math.abs(dollHeight - 1.75 * ppm) < 1e-9, `${mode}: one scale for doll and gate`);
  assert.ok(Math.abs(at.y + reg.groundY * at.k - groundAt(mode, GATE.depth)) < 1e-9, `${mode}: one ground line`);
  assert.ok(Math.abs(at.x + reg.centre * at.k - GATE.x) < 1e-9, `${mode}: opening centred on the path`);
  assert.ok(at.x > 0 && at.x + at.w < 1200 && at.y > 0 && at.y + at.h < 900, `${mode}: whole gate in the picture`);
}
// The flat view keeps her at the gate plane's size wherever she walks.
assert.equal(scaleAt('flat', 0), scaleAt('flat', 1));
assert.equal(scaleAt('flat', 0), scaleAt('stage', GATE.depth));

// Passage uses the painted silhouette. The original outfit clears with room.
const original = { minX: -.82, maxX: .82, minY: -1.775, maxY: 1.6 }; // measured dressed opening card
const pass = passRange(reg, fig, original)!;
assert.ok(pass && pass[0] < GATE.x - PATH_HALF && pass[1] > GATE.x + PATH_HALF, 'she can walk straight through from anywhere on the path');
const wider = passRange(reg, fig, { ...original, minX: -1.1, maxX: 1.1 })!;
assert.ok(wider[1] - wider[0] < pass[1] - pass[0], 'a wider outfit has less room');
assert.equal(passRange(reg, fig, { ...original, minX: -1.5, maxX: 1.5 }), undefined, 'an outfit wider than the opening cannot pass');
assert.equal(passRange(reg, fig, { ...original, maxY: 2.6 }), undefined, 'nor a crown under the lintel');

// Walking: free on the stone, guided through the opening, stopped when too wide.
const front0 = { x: GATE.x, depth: 0 };
assert.deepEqual(walkStep(front0, { x: GATE.x + 300, depth: .1 }, pass), { x: GATE.x + PATH_HALF, depth: .1 }, 'feet stay on the path');
const through = walkStep(front0, { x: GATE.x + 300, depth: .9 }, pass);
assert.deepEqual(through, { x: pass[1], depth: .9 }, 'a crossing step is guided through the opening');
const landing = walkStep({ x: GATE.x, depth: .9 }, { x: GATE.x + 180, depth: .9 }, pass);
assert.deepEqual(landing, { x: GATE.x + 180, depth: .9 }, 'beyond the gate she can stand behind a post');
assert.equal(walkStep(landing, { x: GATE.x + 180, depth: .4 }, pass).x, pass[1], 'coming back she is guided into the opening');
const blocked = walkStep(front0, { x: GATE.x, depth: .9 }, undefined);
assert.equal(side(blocked.depth), -1, 'too wide: she stops in front of the gate');
assert.equal(side(walkStep({ x: GATE.x, depth: .9 }, { x: GATE.x, depth: 0 }, undefined).depth), 1, 'and on the far side, stays there');
assert.equal(walkStep(front0, { x: 0, depth: -3 }, pass).depth, 0);
assert.deepEqual(storedDoll({ x: 9999, depth: 9 }), { x: GATE.x + LANDING_HALF, depth: 1 });
console.log(`Gate study geometry passed: ${metres(reg, reg.openR - reg.openL).toFixed(2)} m opening, ${pxPerMetre(fig, 'stage', GATE.depth).toFixed(1)} px/m at the gate, pass ${pass.map(n => n.toFixed(1)).join('–')} px.`);
