import assert from 'node:assert/strict';
import { resizeSnapshot } from '../src/board/snapshot';
import { readFileSync } from 'node:fs';
import type { BoardItem } from '../src/board/model';
import { FITS, fitOf, fittedSkirt, waistband } from '../studies/plum-fit/fits';
import { EARLIER_SKIRT_X } from '../studies/plum-stage/units';

// The Plum waist fit study compares the earlier skirt placement with at most
// two alternatives. Each changes only the skirt's place and, once, its paper
// size; the folded geometry stays rigid. Fit A, the centred waistband, is now
// the skirt's place in the fresh Plum scene (and so in the pavilion and gate
// openings). Browser behaviour and the rendered ownership maps are checked by
// scripts/check-plum-fit-browser.cjs.
assert.ok(FITS.length <= 3 && FITS[0].id === 'earlier', 'the earlier fit and at most two alternatives');
// The skirt record the study reads (studies/plum-stage/garments.ts imports this file raw).
const board = JSON.parse(readFileSync(new URL('../src/scenes/the-first-plum-blossom.board.json', import.meta.url), 'utf8')) as { items: BoardItem[] };
const original = board.items[1], before = JSON.stringify(original);
const skirts = FITS.map(fit => fittedSkirt(original, fit, EARLIER_SKIRT_X, resizeSnapshot));
assert.equal(JSON.stringify(original), before, 'fitting never changes the original skirt');
assert.deepEqual(skirts[0], { ...original, x: EARLIER_SKIRT_X }, 'the earlier fit is the same skirt in its earlier place');
assert.deepEqual(skirts[1], original, 'the chosen centred fit is the skirt exactly as the scene now places it');
const recipe = JSON.parse(readFileSync(new URL('../src/scenes/the-first-plum-blossom.recipe.json', import.meta.url), 'utf8'));
assert.equal(recipe.pieces.find((p: { name: string }) => p.name === 'skirt').x, -.123, 'the scene recipe centres the waistband');
skirts.forEach((skirt, i) => assert.equal(fitOf(skirt, skirts), i, `${FITS[i].id} is recognised from a saved skirt`));

type Snapshot = { geometries: { position: number[] }[]; parts: { geometry?: number; matrix: number[] }[] };
const points = (item: typeof original) => { const s = item.snapshot as unknown as Snapshot, out: [number, number, number][] = [];
  for (const p of s.parts) { if (p.geometry == null) continue; const g = s.geometries[p.geometry].position, m = p.matrix;
    for (let i = 0; i < g.length; i += 3) out.push([0, 1, 2].map(k => m[k] * g[i] + m[4 + k] * g[i + 1] + m[8 + k] * g[i + 2] + m[12 + k]) as [number, number, number]); }
  return out; };
const span = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const top = (item: typeof original) => waistband(item).top + item.y;
const current = waistband(original);

// Measured in the render, the band is as wide as the Oat top just above it
// (0.875 board units). It was placed 0.12 units (6.2 cm at her scale) to one
// side; the shipped skirt centres it within 0.001 units.
assert.ok(Math.abs(current.width - .875) < .01, `band width ${current.width}`);
assert.ok(Math.abs(EARLIER_SKIRT_X + current.centre - .12) < .01, `earlier band ${EARLIER_SKIRT_X + current.centre} from her`);
assert.ok(Math.abs(original.x + current.centre) < .001, `shipped band ${original.x + current.centre} from her`);

for (const [i, fit] of FITS.entries()) {
  const skirt = skirts[i], band = waistband(skirt), ratio = (fit.skirtCm ?? original.paperSize!.sideCm) / original.paperSize!.sideCm;
  // Same garment: the same folds, print, tilt and paper; only place and size may differ.
  for (const key of ['id', 'title', 'foldRecipe', 'tilt'] as const) assert.deepEqual(skirt[key], original[key], `${fit.id}: ${key} unchanged`);
  assert.equal(skirt.paperSize!.sideCm, fit.skirtCm ?? original.paperSize!.sideCm);
  // Same papers, print and print position on the sheet (a resize scales the sheet with its print, as in the workshop).
  assert.deepEqual((skirt.snapshot as unknown as { materials: unknown }).materials, (original.snapshot as unknown as { materials: unknown }).materials, `${fit.id}: print unchanged`);
  if (!fit.earlier) assert.ok(Math.abs(skirt.x + band.centre) < 1e-3, `${fit.id}: waistband centred on her`);
  assert.ok(Math.abs(top(skirt) - top(original)) < 1e-9, `${fit.id}: waistband stays at her waist`);
  // Rigid paper: every distance between paper points scales by the paper ratio alone.
  const a = points(original), b = points(skirt); assert.equal(a.length, b.length);
  for (let k = 0; k < a.length; k += 37) for (const j of [0, 11, a.length - 1])
    assert.ok(Math.abs(span(b[k], b[j]) - ratio * span(a[k], a[j])) < 1e-6, `${fit.id}: paper is not stretched`);
}
assert.ok(Math.abs(waistband(skirts[1]).width - current.width) < 1e-9, 'centring keeps the same band');
assert.ok(Math.abs(waistband(skirts[2]).width - current.width * 21 / 20) < 1e-9, 'the 21 cm skirt is the same skirt, uniformly larger');
console.log(`Plum fit: band ${current.width.toFixed(3)} u; earlier ${(EARLIER_SKIRT_X + current.centre).toFixed(3)} u off centre, shipped ${(original.x + current.centre).toFixed(4)} u; ${FITS.map(f => f.id).join(', ')} keep rigid paper.`);
