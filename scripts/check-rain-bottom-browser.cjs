/* Production build, real controls. rainBottomStudy exposes observations only.
 * Browser emulation in Chromium: not a device trial, and nothing here is folded in paper.
 * Measurements are board units (one board unit is 10 cm of paper).
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/check-rain-bottom-browser.cjs
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/rain-bottom-check'; fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true }); page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const button = n => page.getByRole('button', { name: n, exact: true }), choose = p => page.getByLabel('Choose a piece', { exact: true }).selectOption(p);
    const arrangement = n => page.locator(`#arrangement-${n}`);
    const ready = () => page.waitForFunction(() => window.rainBottomStudy);
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(rainBottomStudy.getState()))), inspect = () => page.evaluate(() => rainBottomStudy.inspect());
    const status = () => page.locator('#status').textContent();
    const pixels = () => page.locator('#garden').evaluate(c => c.toDataURL()), closeUp = () => page.evaluate(() => rainBottomCloseUp());
    const save = (name, data) => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(data.split(',')[1], 'base64'));
    const photo = async name => { save(name, await pixels()); save(name + '-close', await closeUp()); };
    const close = (a, b, tolerance, label) => assert(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);
    const UNDER = 0, BLOUSE = 1, OVER = 5;

    // Reach the study from Paper studies. Other saves, the blouse study's included, stay untouched.
    await page.goto(new URL('studies/index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'old-board-do-not-overwrite', 'paper-couture:rain-doorway-stage:1': 'rain-doorway-untouched', 'paper-couture:rain-blouse-study:1': 'rain-blouse-untouched' };
    await page.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.getByRole('link', { name: 'Try the blouse and skirt arrangements', exact: true }).click(); await ready();

    // The opening is the baseline: the scene's wrap skirt, slid 0.123 so its waistband is centred, under the fixed blouse.
    const initial = await state(), start = await inspect();
    const source = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/scenes/rain-shelter-planter.board.json'), 'utf8')), pose = source.appearance.guideTransforms.one;
    const tops = JSON.parse(fs.readFileSync(path.join(__dirname, '../studies/rain-blouse/garments.json'), 'utf8')), bottoms = JSON.parse(fs.readFileSync(path.join(__dirname, '../studies/rain-bottom/garments.json'), 'utf8'));
    assert.equal(initial.items.length, 6);
    assert.deepEqual(initial.items[UNDER].snapshot, source.items[0].snapshot); assert.deepEqual(initial.items[UNDER].foldRecipe, source.items[0].foldRecipe); assert.deepEqual(initial.items[UNDER].paperSize, { sideCm: 20 });
    close(initial.items[UNDER].x, source.items[0].x - pose.x - .123, 1e-12, 'skirt slid 0.123'); close(initial.items[UNDER].y, source.items[0].y - pose.y, 1e-12, 'skirt at the scene\'s height');
    for (const [slot, i] of [[2, 2], [3, 3], [4, 4]]) { assert.deepEqual(initial.items[slot].snapshot, source.items[i].snapshot); close(initial.items[slot].x, source.items[i].x - pose.x, 1e-12, 'scene place'); close(initial.items[slot].y, source.items[i].y - pose.y, 1e-12, 'scene place'); }
    assert.deepEqual(initial.items[BLOUSE].snapshot, tops.blouse.snapshot); assert.deepEqual(initial.items[BLOUSE].foldRecipe, { design: 'blouse' }); assert.deepEqual(initial.items[BLOUSE].paperSize, { sideCm: 21 });
    assert.deepEqual(initial.items[OVER].snapshot, bottoms.pleats.snapshot); assert.deepEqual(initial.items[OVER].foldRecipe, { design: 'pleats', pleats: 'classic' }); assert.deepEqual(initial.items[OVER].paperSize, { sideCm: 16 });
    assert.deepEqual(initial.worn, { under: true, blouse: true, leftBoot: true, rightBoot: true, umbrella: true, over: false });
    assert.equal(start.arrangement, 'overlap'); assert.match(await arrangement(1).textContent(), /^Now: 1 · /);

    /** What stays fixed in every arrangement: the blouse, the boots, the umbrella and her place. */
    const fixed = s => ({ blouse: s.items[BLOUSE], boots: [s.items[2], s.items[3]], umbrella: s.items[4].paperSize, doll: s.doll });
    /** The junction of one arrangement, at the opening or the doorway. */
    async function junction(label, { id, bottom, over, visibleJoin }) {
      const s = await state(), r = await inspect(), j = r.junction;
      assert.equal(r.arrangement, id, label); assert.equal(j.bottom, bottom); assert.equal(j.over, over);
      assert.equal(s.worn.under, !over); assert.equal(s.worn.over, over); assert.equal(s.items[over ? OVER : UNDER].foldRecipe.design, bottom);
      // Both skirts sit with their upper edge at -0.015, and the blouse's paper ends at -0.113: 0.098 of one lies behind the other.
      close(j.bottomUpperEdge, -.015, .002, `${label}: skirt height`); close(j.blouseHemPaper, -.113, .002, `${label}: blouse hem`); close(j.overlap, .098, .003, `${label}: overlap`);
      // Never cropped: no bare card between the blouse and the bottom.
      assert.equal(j.visible.cardBetween, 0, `${label}: no card shows between them`);
      // Where the eye sees the join: at the blouse's hem when it hangs over, at the waistband when the skirt lies over it.
      close(j.visible.blouseEnds, visibleJoin, .006, `${label}: the blouse's visible paper ends`); close(j.visible.bottomBegins, visibleJoin, .006, `${label}: the bottom's visible paper begins`);
      // The waistband is centred on her.
      close(j.waistband[0] + j.waistband[1], 0, .011, `${label}: waistband centred on her ${JSON.stringify(j.waistband)}`);
      assert(r.gripFromHandPx < 1e-6, `${label}: grip in her hand`);
      assert.deepEqual(fixed(s).blouse, initial.items[BLOUSE], `${label}: the blouse is untouched`); assert.deepEqual(fixed(s).boots, [initial.items[2], initial.items[3]]);
      return j;
    }
    const ARR = [{ id: 'overlap', bottom: 'skirt', over: false, visibleJoin: -.113 }, { id: 'tucked', bottom: 'skirt', over: true, visibleJoin: -.015 }, { id: 'pleated', bottom: 'pleats', over: true, visibleJoin: -.015 }];
    const report = {}, bare = {};
    for (const [i, arr] of ARR.entries()) {
      const before = await state();
      await arrangement(i + 1).click(); assert.match(await arrangement(i + 1).textContent(), /^Now: /);
      for (const other of [1, 2, 3]) if (other !== i + 1) assert.doesNotMatch(await arrangement(other).textContent(), /^Now: /);
      report[arr.id] = { opening: await junction(`${arr.id} at the opening`, arr) }; await photo(`${i + 1}-${arr.id}-opening`);
      // Each arrangement is one Undo step (the first is already the opening).
      if (i) { await button('Undo').click(); assert.deepEqual(await state(), before); await arrangement(i + 1).click(); }
      // Umbrella open, and at the doorway: the same junction, the grip still in her hand.
      await button('Open umbrella').click(); await junction(`${arr.id}, umbrella open`, arr); await photo(`${i + 1}-${arr.id}-opening-open`);
      await button('Approach the doorway').click(); report[arr.id].doorway = await junction(`${arr.id} at the doorway`, arr); await photo(`${i + 1}-${arr.id}-doorway-open`);
      await button('Close umbrella').click(); await junction(`${arr.id} at the doorway, closed`, arr); await photo(`${i + 1}-${arr.id}-doorway`);
      // Blouse removed, at the doorway and back at the opening: the bottom stays as it was, centred on her.
      await choose('blouse'); await button('Lay beside her').click();
      { const r = await inspect(); assert.equal(r.junction.visible, null); close(r.junction.waistband[0] + r.junction.waistband[1], 0, .011, 'waistband centred without the blouse'); close(r.junction.bottomUpperEdge, -.015, .002, 'skirt height'); report[arr.id].withoutBlouse = r.junction; }
      await photo(`${i + 1}-${arr.id}-doorway-no-blouse`);
      await button('Back to the pavement').click(); await photo(`${i + 1}-${arr.id}-opening-no-blouse`); bare[arr.id] = await closeUp();
      await choose('blouse'); await button('Put on').click(); await junction(`${arr.id}, blouse back on`, arr);
    }
    // With the blouse removed, arrangements 1 and 2 are the same picture: only the stacking differs. The pleated skirt is another.
    assert.equal(bare.overlap, bare.tucked, 'the same skirt in the same place'); assert.notEqual(bare.pleated, bare.tucked);

    // The bottoms are moved between the two places, not rebuilt: an edited skirt stays edited.
    await arrangement(1).click(); await choose('under'); await page.getByLabel('Paper square (cm)', { exact: true }).fill('21'); await button('Apply paper size').click();
    const resized = await state(); assert.deepEqual(resized.items[UNDER].paperSize, { sideCm: 21 }); assert.equal(resized.items[UNDER].foldRecipe.design, 'skirt');
    await arrangement(2).click(); const moved = await state(); assert.deepEqual(moved.items[OVER], resized.items[UNDER], 'the resized skirt itself moves over the hem'); assert.deepEqual(moved.items[UNDER], resized.items[OVER]);
    assert.equal((await inspect()).arrangement, 'tucked');
    await button('Undo').click(); await button('Undo').click(); assert.deepEqual((await state()).items[UNDER].paperSize, { sideCm: 20 });

    // Refold keeps each bottom its own design, in its place.
    const table = page.frameLocator('.refold-table iframe');
    const refold = async title => { await button('Paper, pattern & Refold').click(); await table.getByLabel('Folding steps').waitFor(); await button('Fold and return').waitFor(); assert.equal(await page.locator('#refold-title').textContent(), title); };
    const returned = async () => { await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' }); };
    await arrangement(3).click(); const pleated = await state(); await choose('over'); await refold('Refold this pleated skirt'); await returned(); assert.deepEqual(await state(), pleated, 'an unchanged Refold returns the pleated skirt');
    await arrangement(2).click(); const tucked = await state(); await choose('over'); await refold('Refold this skirt'); await button('Cancel refold').click(); assert.deepEqual(await state(), tucked);

    // The wardrobe controls still work, and a mix that is not one of the three is not called one.
    await choose('under'); await button('Put on').click(); { const s = await state(); assert(s.worn.under && s.worn.over); assert.equal((await inspect()).arrangement, null); for (const n of [1, 2, 3]) assert.doesNotMatch(await arrangement(n).textContent(), /^Now: /); }
    await button('Undo').click(); assert.deepEqual(await state(), tucked);

    // Reload keeps the arrangement and its picture; the photograph is the canvas; Restore opening returns the baseline.
    const image = await pixels(); await page.reload(); await ready(); assert.deepEqual(await state(), tucked); assert.equal(await pixels(), image); assert.equal((await inspect()).arrangement, 'tucked');
    const download = page.waitForEvent('download'); await button('Photograph').click(); const d = await download; await d.saveAs(path.join(out, 'download.png'));
    assert.equal(d.suggestedFilename(), 'rain-bottom-stage.png'); assert.equal(fs.readFileSync(path.join(out, 'download.png')).toString('base64'), (await pixels()).split(',')[1]);
    await button('Restore opening').click(); assert.deepEqual(await state(), initial); await button('Undo').click(); assert.deepEqual(await state(), tucked);

    // A save whose two bottom places hold the same skirt, or another design, is not accepted and is left untouched.
    const key = await page.evaluate(() => rainBottomStudy.saveKey), good = await page.evaluate(k => localStorage.getItem(k), key);
    const twice = JSON.parse(good); twice.items[UNDER] = twice.items[OVER]; const bad = JSON.stringify(twice);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, bad]); await page.reload(); await ready();
    assert.match(await status(), /could not be read and has been left untouched/); assert.equal(await page.evaluate(k => localStorage.getItem(k), key), bad); assert.equal((await inspect()).arrangement, 'overlap');
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, good]); await page.reload(); await ready(); assert.deepEqual(await state(), tucked);

    // Narrow layouts keep the arrangement buttons usable.
    for (const viewport of [{ width: 1024, height: 1366 }, { width: 820, height: 1180 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${viewport.width}`);
      for (const id of ['arrangement-1', 'arrangement-2', 'arrangement-3', 'umbrella']) { await page.locator('#' + id).scrollIntoViewIfNeeded(); assert((await page.locator('#' + id).boundingBox()).height >= 44, `${id} is a 44 px target at ${viewport.width}`); }
    }
    assert.deepEqual(await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(others)), others, 'other saves untouched');
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ units: 'board units; one board unit is 10 cm of paper, and 51.85 cm at the doll\'s imagined human scale (her 3.375 units taken as 1.75 m)', junctions: report,
      checks: 'baseline opening, three arrangements at the opening and doorway with the umbrella open and closed, blouse removed and put back, one Undo step each, bottoms moved not rebuilt, Refold and Cancel, free dressing, reload, photograph, Restore opening, rejected saves, narrow layouts, save isolation',
      limits: 'Chromium emulation of a production build. No device trial; nothing folded in paper.' }, null, 2));
    console.log('PASS rain bottom: three arrangements with the fixed blouse; none cropped, each waistband centred on her; the tucked skirt is the baseline skirt in the same place; grip, Undo, reload and saves hold.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
