// The Cross-wrap top's shoulder choice in the workshop, recorded in the fold
// recipe. A top saved before the choice existed refolds unchanged and keeps its
// saved recipe; a deeper-shoulder top keeps its shoulders through resizing, a
// new paper, an unchanged Refold and reload. Ordinary controls only; fresh
// browser profile. Run against a production build with BASE_URL,
// PLAYWRIGHT_MODULE and CHROMIUM_EXECUTABLE_PATH.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const root = path.join(__dirname, '..');
// First Tracks as shipped before the shoulder choice existed: a saved board's classic top, recipe without `shoulder`.
const scene = JSON.parse(fs.readFileSync(path.join(root, 'scripts/fixtures/first-tracks-in-front-classic-shoulders.board.json'), 'utf8'));
const fresh = JSON.parse(fs.readFileSync(path.join(root, 'src/scenes/first-tracks-in-front.board.json'), 'utf8'));
const deeper = JSON.parse(fs.readFileSync(path.join(root, 'studies/plum-shoulder/deeper-shoulder-top.json'), 'utf8'));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', error => errors.push(String(error)));
    const button = (scope, name) => scope.getByRole('button', { name, exact: true });
    const read = () => page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state)));
    const openBoard = async () => { await page.getByRole('button', { name: /^View board/ }).click(); await page.waitForFunction(() => paperCouture.pinboard.state.items.length > 0); };
    const select = id => page.getByLabel('Selected board piece', { exact: true }).selectOption(id);
    const edit = button(page, 'Refold this cross-wrap top'), finish = button(page, 'Fold and return');
    const table = page.frameLocator('iframe[title="Refold this cross-wrap top"]');
    const shoulderParam = () => table.locator('body').evaluate(() => new URLSearchParams(location.search).get('shoulder'));
    const open = async () => { await edit.click(); await table.getByLabel('Folding steps').waitFor(); };
    const done = async () => { await finish.click(); await page.locator('.refold-table').waitFor({ state: 'detached' }); };
    const paperOf = item => item.snapshot.materials.find(m => m.paper?.side === 'front').paper.id;

    // A First Tracks board saved before the shoulder choice existed, with deeper shoulders now the default.
    assert.deepEqual(scene.items[0].foldRecipe, { design: 'wrap-top' });
    assert.deepEqual(fresh.items[0].foldRecipe, { design: 'wrap-top', shoulder: 'deeper' }, 'the fresh scene records deeper shoulders');
    assert.deepEqual(fresh.items[0].snapshot, deeper, 'and wears the deeper top');
    assert.deepEqual(fresh.items.slice(1), scene.items.slice(1), 'everything else as before');
    await page.goto(new URL('?studio=1', base).href);
    await page.evaluate(board => localStorage.setItem('paper-couture.pinboard.v1', JSON.stringify(board)), scene);
    await page.reload(); await openBoard();
    const top = scene.items[0].id; await select(top);
    const before = await read();
    await open(); assert.equal(await shoulderParam(), 'classic', 'an older top opens with the shoulders it was folded with');
    await done();
    assert.deepEqual(await read(), before, 'an unchanged Refold reproduces the older top exactly, recipe included');
    // A new paper keeps the classic shoulders and the saved recipe.
    await open(); await table.getByRole('radio', { name: 'Plum seed', exact: true }).click(); await done();
    const repapered = await read(), older = repapered.items[0];
    assert.equal(paperOf(older), 'plum-seed'); assert.deepEqual(older.foldRecipe, { design: 'wrap-top' });
    assert.deepEqual(older.snapshot.geometries, before.items[0].snapshot.geometries, 'the same classic folds');
    assert.deepEqual(repapered.items.slice(1), before.items.slice(1), 'nothing else on the board changes');
    await button(page, 'Undo').click(); assert.deepEqual(await read(), before);

    // Reload keeps the older top as saved.
    await page.reload(); await openBoard(); assert.deepEqual(await read(), before, 'reload keeps the older top');
    // A new top, folded with the default shoulders and pinned through the workshop: deeper.
    await page.goto(new URL('?design=wrap-top&paper=oat-linen&turn=0&step=99&view=display', base).href);
    await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving && paperCouture.controller.finished);
    await button(page, 'Pinboard').click();
    await page.getByLabel('Starting square size', { exact: true }).selectOption('18');
    await button(page, 'Pin current piece').click(); await page.keyboard.press('Escape');
    const pinned = await read(), made = pinned.items.at(-1);
    assert.deepEqual(made.foldRecipe, { design: 'wrap-top', shoulder: 'deeper' }, 'the default is deeper, and the recipe records it');
    assert.deepEqual(made.snapshot, deeper, 'the same deeper top as the shoulder study');
    assert.deepEqual(pinned.items.slice(0, -1), before.items, 'the saved board is kept');
    await openBoard(); await select(made.id);
    // An unchanged Refold keeps them.
    await open(); assert.equal(await shoulderParam(), 'deeper'); await done();
    assert.deepEqual(await read(), pinned, 'an unchanged Refold reproduces the deeper top');
    // Resizing keeps them.
    await page.getByLabel('Selected piece paper square in centimetres', { exact: true }).fill('20'); await button(page, 'Apply paper size').click();
    const resized = (await read()).items.find(i => i.id === made.id);
    assert.equal(resized.paperSize.sideCm, 20); assert.deepEqual(resized.foldRecipe, made.foldRecipe);
    assert.deepEqual(resized.snapshot.geometries, made.snapshot.geometries, 'resizing keeps the deeper fold');
    // So does a new paper, folded at the new size.
    await open(); assert.equal(await shoulderParam(), 'deeper');
    await table.getByRole('radio', { name: 'Houndstooth', exact: true }).click(); await done();
    const houndstooth = (await read()).items.find(i => i.id === made.id);
    assert.equal(paperOf(houndstooth), 'houndstooth'); assert.deepEqual(houndstooth.foldRecipe, made.foldRecipe);
    assert.deepEqual(houndstooth.snapshot.geometries, made.snapshot.geometries, 'a new paper keeps the deeper fold');
    assert.equal(houndstooth.paperSize.sideCm, 20, 'at the size it was given');
    for (const [i, part] of houndstooth.snapshot.parts.entries()) part.matrix.forEach((v, j) => assert.ok(Math.abs(v - resized.snapshot.parts[i].matrix[j]) < 1e-12, 'folded at 20 cm, as resized'));
    const inHoundstooth = await read();
    await open(); await done(); assert.deepEqual(await read(), inHoundstooth, 'and refolds unchanged');
    // Reload keeps everything, and Refold still opens with the deeper shoulders.
    const saved = await read();
    await page.reload(); await openBoard();
    assert.deepEqual(await read(), saved);
    await select(made.id); await open(); assert.equal(await shoulderParam(), 'deeper');
    await button(page, 'Cancel refold').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual(errors, []);
    console.log('PASS wrap-top shoulder recipe, deeper by default: an older top reloads and refolds unchanged with its saved recipe, and keeps its shoulders in a new paper; a deeper top records them and keeps them through an unchanged Refold, resizing, a new paper at the new size and reload.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
