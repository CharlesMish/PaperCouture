/* Plum Blossom shoulder fit study, against a production build. Buttons, the
 * piece selector, the size controls and the shared folding table perform every
 * change; `plumShoulderStudy` and `plumShoulderWhich` only observe. Shoulders
 * are read from an ownership map of the same render, with antialiased edge
 * pixels left unowned. Run with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM;
 * pictures go to OUT_DIR. Tablet and phone sizes are Chromium emulation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/plum-shoulder-check';
fs.mkdirSync(out, { recursive: true });
const report = {};
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, acceptDownloads: true });
    page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const choose = part => page.getByLabel('Choose a piece', { exact: true }).selectOption(part);
    const raw = () => page.evaluate(() => JSON.parse(JSON.stringify(plumShoulderStudy.getState())));
    // Where a laid-aside piece rests is not part of the outfit; it is compared on reload.
    const state = async () => { const { loose, ...rest } = await raw(); return rest; };
    const fold = () => page.evaluate(() => plumShoulderStudy.inspect().shoulder);
    const picture = () => page.locator('#garden').evaluate(c => c.toDataURL());
    const photo = async name => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await picture()).split(',')[1], 'base64'));
    const edges = keys => page.evaluate(k => plumShoulderWhich.shoulders(k), keys);
    const capelet = async on => { if ((await state()).worn.capelet !== on) await page.locator('#capelet').click(); };
    const wear = async (part, on) => { await choose(part); if ((await state()).worn[part] !== on) await button(on ? 'Put on' : 'Lay beside her').click(); };
    const TOP = ['top:front', 'top:back', 'top:lining'];
    // The top's sloping edge against her arm line (read with the top laid aside), in px at 200 px per unit; + is outside.
    const proud = async () => {
      await capelet(false); const top = (await edges(TOP)).rows; await wear('top', false);
      const arm = (await edges(['doll'])).rows; await wear('top', true);
      return top.flatMap((r, i) => [arm[i].left - r.left, r.right - arm[i].right]);
    };
    const oat = async () => { await capelet(true); const v = (await edges(['capelet:front'])).oatOutsideCapeletCm2; await capelet(false); return v; };

    await page.goto(new URL('index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'preserve-this-old-board', 'paper-couture:pavilion-study:1': 'pavilion-save-untouched',
      'paper-couture:plum-fit-study:1': 'fit-save-untouched', 'paper-couture:gate-study:1': 'gate-save-untouched', 'shoulder-unrelated-setting': 'untouched' };
    await page.evaluate(o => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.goto(new URL('studies/plum-shoulder/index.html', base).href); await page.waitForFunction(() => window.plumShoulderStudy);
    const initial = await state();
    assert.equal(await fold(), 0, 'opens on the classic shoulder fold, the fixed evidence');
    const fresh = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/scenes/the-first-plum-blossom.board.json'), 'utf8'));
    assert.deepEqual(initial.worn, { top: true, skirt: true, capelet: false });
    assert.equal(initial.items[1].x, -0.12300000000000003, 'with the centred skirt, fit A');
    // The classic top (saved before the shoulder choice) refolds unchanged, with deeper shoulders now the default.
    await choose('top'); await button('Paper, pattern & Refold').click();
    const legacyTable = page.frameLocator('.refold-table iframe'); await legacyTable.getByLabel('Folding steps').waitFor();
    assert.equal(await legacyTable.locator('body').evaluate(() => new URLSearchParams(location.search).get('shoulder')), 'classic');
    await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual((await state()).items, initial.items, 'an unchanged Refold keeps the classic top exactly'); assert.equal(await fold(), 0);
    assert.deepEqual(await state(), initial, 'nothing to undo: the board is as it was');
    await page.locator('#which summary').click();
    const legend = await page.locator('#which-legend li').allTextContents();
    for (const name of ['Doll card', 'Oat top', 'Oat top, lining', 'Capelet', 'Capelet, lining']) assert(legend.includes(name), `legend names ${name}`);

    // Shipped: the top stands proud of her arms, and Oat shows beyond the capelet.
    const shipped = report.shipped = { proudPx: await proud(), oatBeyondCapeletCm2: await oat() };
    assert(shipped.proudPx.every(d => d >= 2 && d <= 4), `shipped top 2–4 px outside her arms: ${shipped.proudPx}`);
    assert.ok(shipped.oatBeyondCapeletCm2 > 15, 'a strip of Oat beyond the capelet');
    await photo('shipped-off'); await capelet(true); await photo('shipped-on'); await capelet(false);
    assert.deepEqual(await state(), initial, 'looking changes nothing');

    // Deeper: only the top's folded geometry changes.
    await page.locator('#shoulder').click(); assert.equal(await fold(), 1);
    const deeper = await state();
    assert.deepEqual({ ...deeper, items: deeper.items.slice(1) }, { ...initial, items: initial.items.slice(1) }, 'skirt, capelet, her place and outfit are kept');
    const [a, b] = [initial.items[0], deeper.items[0]];
    assert.deepEqual({ ...b, snapshot: null, foldRecipe: null }, { ...a, snapshot: null, foldRecipe: null }, 'the top keeps its place, size and title');
    assert.deepEqual(b.foldRecipe, { design: 'wrap-top', shoulder: 'deeper' }, 'and its recipe records the deeper shoulders');
    assert.deepEqual(a.foldRecipe, { design: 'wrap-top' }, 'the classic top was saved before the choice');
    assert.deepEqual({ ...b, x: 0 }, { ...fresh.items[0], x: 0 }, 'the deeper top is the one fresh Plum arrangements now wear');
    assert.deepEqual(b.snapshot.materials, a.snapshot.materials, 'and its paper and print'); assert.deepEqual(b.snapshot.parts, a.snapshot.parts);
    assert.notDeepEqual(b.snapshot.geometries, a.snapshot.geometries);
    const after = report.deeper = { proudPx: await proud(), oatBeyondCapeletCm2: await oat() };
    // Each contour is rasterised independently with antialiased pixels unowned.
    // This Chromium reports one -2 px sample on the unchanged #80 baseline too.
    // Keep the 1 px outward limit and subpixel mean, allowing 2 px inward.
    assert(after.proudPx.every(d => d >= -2 && d <= 1), `deeper top stays within the sampled arm contour: ${after.proudPx}`);
    assert(after.proudPx.reduce((sum, d) => sum + Math.abs(d), 0) / after.proudPx.length < 1, 'mean shoulder deviation stays below 1 px');
    assert.ok(after.oatBeyondCapeletCm2 < 5 && after.oatBeyondCapeletCm2 < shipped.oatBeyondCapeletCm2 / 5, `the capelet covers the shoulders (${after.oatBeyondCapeletCm2} cm²)`);
    await photo('deeper-off'); await capelet(true); await photo('deeper-on'); await capelet(false);
    assert.deepEqual(await state(), deeper);

    // Removing and replacing the top, with the capelet off and on, returns exactly.
    const deeperPicture = await picture();
    await wear('top', false); assert.equal((await edges(TOP)).rows.every(r => r.left === null), true, 'top laid aside');
    await wear('top', true); assert.deepEqual(await state(), deeper); assert.equal(await picture(), deeperPicture, 'replaced, the same picture');
    await capelet(true); const capeletPicture = await picture();
    await wear('top', false); await photo('deeper-notop-on'); await wear('top', true);
    assert.equal(await picture(), capeletPicture, 'replaced under the capelet, the same picture'); await capelet(false);
    // The skirt off and on leaves the shoulders alone.
    await wear('skirt', false); await wear('skirt', true); assert.deepEqual(await state(), deeper);

    // Back to the shipped fold, and Undo returns the deeper one.
    await page.locator('#shoulder').click(); assert.equal(await fold(), 0); assert.deepEqual((await state()).items, initial.items);
    await button('Undo').click(); assert.deepEqual(await state(), deeper);

    // Sizing: a larger top keeps the deeper fold, at the new size; Undo restores it.
    await choose('top'); await page.locator('#paper-size').fill('20'); await button('Apply paper size').click();
    const larger = await state(); assert.equal(larger.items[0].paperSize.sideCm, 20); assert.equal(await fold(), 1, 'a resized top keeps its shoulder fold');
    assert.deepEqual(larger.items[0].snapshot.geometries, deeper.items[0].snapshot.geometries, 'sizing changes no fold');
    report.deeper20 = { oatBeyondCapeletCm2: await oat() }; await photo('deeper-20cm');
    await page.locator('#shoulder').click(); assert.equal(await fold(), 0, 'and the shipped fold can be compared at 20 cm too');
    assert.equal((await state()).items[0].paperSize.sideCm, 20); report.shipped20 = { oatBeyondCapeletCm2: await oat() };
    // Undo walks back through the capelet changes, the fold change and the resize.
    for (let i = 0; i < 6; i++) await button('Undo').click();
    assert.deepEqual(await state(), deeper);

    // Refold: Cancel keeps the deeper top; Fold and return folds the recorded deeper shoulders again.
    await choose('top');
    const table = page.frameLocator('.refold-table iframe');
    const open = async () => { await button('Paper, pattern & Refold').click(); await table.getByLabel('Folding steps').waitFor(); };
    await open(); assert.equal(await table.locator('body').evaluate(() => paperCouture.garmentId), 'wrap-top');
    assert.equal(await table.locator('body').evaluate(() => new URLSearchParams(location.search).get('shoulder')), 'deeper', 'the table opens with the recorded shoulders');
    await button('Cancel refold').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual(await state(), deeper, 'a cancelled Refold changes nothing');
    await open(); await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.equal(await fold(), 1, 'an unchanged Refold keeps the deeper shoulders');
    assert.deepEqual(await state(), deeper, 'and returns the same top to her');
    // A new paper through Refold keeps them too.
    await open(); await table.locator('button[aria-label="Plum seed"]').click();
    await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    const repapered = await state(); assert.equal(await fold(), 1, 'a top in a new paper keeps the deeper shoulders');
    assert.equal(repapered.items[0].snapshot.materials.find(m => m.paper?.side === 'front').paper.id, 'plum-seed', 'in its new paper');
    assert.deepEqual(repapered.items[0].foldRecipe, { design: 'wrap-top', shoulder: 'deeper' });
    assert.deepEqual(repapered.items[0].snapshot.geometries, deeper.items[0].snapshot.geometries, 'the same folded sheet');
    await photo('deeper-plum-seed');
    // The shoulder choice itself can be changed at the Refold table.
    await open(); await page.getByLabel('Jump to a fold choice', { exact: true }).selectOption('wrapShoulder');
    await table.getByRole('button', { name: 'Classic shoulders', exact: true }).click();
    await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.equal(await fold(), 0, 'chosen at the table, the classic shoulders return');
    assert.deepEqual((await state()).items[0].foldRecipe, { design: 'wrap-top', shoulder: 'classic' });
    await button('Undo').click(); await button('Undo').click(); assert.deepEqual(await state(), deeper, 'Undo brings back the deeper Oat top');

    // Reload is exact; the photograph is the displayed picture.
    const png = await picture(), saved = await raw();
    await page.reload(); await page.waitForFunction(() => window.plumShoulderStudy);
    assert.deepEqual(await raw(), saved); assert.equal(await picture(), png, 'reload renders identically'); assert.equal(await fold(), 1);
    const pending = page.waitForEvent('download'); await button('Photograph').click(); const dl = await pending;
    const file = path.join(out, 'download.png'); await dl.saveAs(file);
    assert.equal(dl.suggestedFilename(), 'plum-shoulder-stage.png');
    assert.equal(fs.readFileSync(file).toString('base64'), png.split(',')[1], 'download is the displayed photograph');
    await button('Walk beneath the roof').click(); await photo('deeper-shelter'); assert.equal(await fold(), 1); await button('Back to the path').click();
    await button('Restore opening').click(); assert.deepEqual(await state(), initial, 'Restore opening brings back the shipped top');
    assert.deepEqual(await page.evaluate(o => Object.fromEntries(Object.keys(o).map(k => [k, localStorage.getItem(k)])), others), others, 'other saves are untouched');

    for (const [w, h] of [[1024, 1366], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no horizontal overflow at ${w}px`);
      if (w <= 390) for (const btn of await page.locator('button:visible').all()) assert((await btn.boundingBox()).height >= 44, 'controls at least 44 CSS pixels tall');
      await page.screenshot({ path: path.join(out, `layout-${w}x${h}.png`), fullPage: true });
    }
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    console.log('PASS plum shoulder: the classic top (fixed evidence) refolds unchanged under the deeper default, stands proud of her arms and visible beyond the capelet; deeper fold flush and covered; only the top\'s fold changes; removal and replacement, Undo, sizing, Refold cancel, unchanged return and new paper keeping the deeper shoulders, the shoulder choice at the table, exact reload, photograph, isolated saves, tablet and phone layout emulation.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
