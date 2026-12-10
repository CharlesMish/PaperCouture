/* Production build, real controls and pointer. rainBlouseStudy exposes observations only.
 * Browser emulation in Chromium: not a device trial, and nothing here is folded in paper.
 *
 *   npm run build && npx vite preview --port 4173 &
 *   node scripts/check-rain-blouse-browser.cjs
 */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/rain-blouse-check'; fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true }); page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const button = n => page.getByRole('button', { name: n, exact: true }), choose = p => page.getByLabel('Choose a piece', { exact: true }).selectOption(p);
    const ready = () => page.waitForFunction(() => window.rainBlouseStudy);
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(rainBlouseStudy.getState()))), inspect = () => page.evaluate(() => rainBlouseStudy.inspect());
    const status = () => page.locator('#status').textContent();
    const pixels = () => page.locator('#garden').evaluate(c => c.toDataURL());
    const photo = async name => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await pixels()).split(',')[1], 'base64'));
    const point = async p => { const b = await page.locator('#garden').boundingBox(); return { x: b.x + p.x * b.width / 1200, y: b.y + p.y * b.height / 900 }; };
    const pick = part => page.evaluate(part => { const c = part === 'doll' ? rainBlouseStudy.head() : rainBlouseStudy.garmentCentre(part); for (let r = 0; r < 300; r += 6) for (let a = 0; a < 24; a++) { const p = { x: c.x + Math.cos(a / 24 * Math.PI * 2) * r, y: c.y + Math.sin(a / 24 * Math.PI * 2) * r }; if (rainBlouseStudy.hit(p.x, p.y) === part) return p; } return null; }, part);
    const drag = async (from, to) => { await page.locator('#garden').scrollIntoViewIfNeeded(); assert(from, 'reachable drawn paper'); const a = await point(from), b = await point(to); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 12 }); await page.mouse.up(); };
    const SHIRT = 1, BLOUSE = 5, VEST = 6;
    const close = (a, b, tolerance, label) => assert(Math.abs(a - b) <= tolerance, `${label}: ${a} vs ${b}`);
    /** Same geometry, compared number by number: a resized capture can differ in the last float bit. */
    const sameSnapshot = (a, b, tolerance = 0) => {
      assert.deepEqual(a.materials, b.materials); assert.equal(a.geometries.length, b.geometries.length); assert.equal(a.parts.length, b.parts.length);
      let worst = 0; const walk = (x, y) => { if (typeof x === 'number') worst = Math.max(worst, Math.abs(x - y)); else if (x && typeof x === 'object') for (const k of Object.keys(x)) walk(x[k], y?.[k]); else assert.equal(x, y); };
      walk(a.geometries, b.geometries); walk(a.parts, b.parts); assert(worst <= tolerance, `snapshot differs by ${worst}`);
    };

    // Reach the study from Paper studies; other saves, the rain doorway's included, stay untouched.
    await page.goto(new URL('studies/index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'old-board-do-not-overwrite', 'paper-couture:rain-doorway-stage:1': 'rain-doorway-untouched', 'paper-couture:pavilion-study:1': 'pavilion-untouched' };
    await page.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.getByRole('link', { name: 'Try the blouse at the rain doorway', exact: true }).click(); await ready();

    // The original opening: the rain scene's five pieces exactly, all worn; the two spare tops beside her.
    const initial = await state(), start = await inspect();
    const source = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/scenes/rain-shelter-planter.board.json'), 'utf8')), pose = source.appearance.guideTransforms.one;
    assert.equal(initial.items.length, 7);
    for (let i = 0; i < 5; i++) {
      assert.deepEqual(initial.items[i].snapshot, source.items[i].snapshot); assert.deepEqual(initial.items[i].foldRecipe, source.items[i].foldRecipe);
      assert.deepEqual(initial.items[i].paperSize, source.items[i].paperSize); assert.equal(initial.items[i].tilt, source.items[i].tilt);
      close(initial.items[i].x, source.items[i].x - pose.x, 1e-12, 'original place'); close(initial.items[i].y, source.items[i].y - pose.y, 1e-12, 'original place');
    }
    assert.deepEqual(initial.worn, { skirt: true, shirt: true, leftBoot: true, rightBoot: true, umbrella: true, blouse: false, vest: false });
    assert.deepEqual(initial.items[BLOUSE].foldRecipe, { design: 'blouse' }); assert.deepEqual(initial.items[BLOUSE].paperSize, { sideCm: 21 });
    assert.deepEqual(initial.items[VEST].foldRecipe, { design: 'vest', vestLength: 'short' }); assert.deepEqual(initial.items[VEST].paperSize, { sideCm: 17 });
    assert.deepEqual(initial.items[SHIRT].foldRecipe, { design: 'camp-shirt' });
    const garments = JSON.parse(fs.readFileSync(path.join(__dirname, '../studies/rain-blouse/garments.json'), 'utf8'));
    assert.deepEqual(initial.items[BLOUSE].snapshot, garments.blouse.snapshot); assert.deepEqual(initial.items[VEST].snapshot, garments.vest.snapshot);
    assert.equal(start.skirtCentred, false); assert(start.gripFromHandPx < 1e-6); await photo('01-original-opening');
    for (const p of ['doll', 'skirt', 'shirt', 'leftBoot', 'rightBoot', 'umbrella', 'blouse', 'vest']) assert(await pick(p), p + ' reachable in the opening');
    // The camp shirt's known fit: sleeves over both elbows, the waistband covered on her left.
    assert.equal(start.showing.left.elbowCm2, 0); assert.equal(start.showing.right.elbowCm2, 0);

    // Her bare arms, for comparison: every top laid aside.
    await choose('shirt'); await button('Lay beside her').click();
    const bare = await inspect(); assert(bare.showing.right.elbowCm2 > 1.4 && bare.showing.left.elbowCm2 > 1.4); await photo('02-no-top');

    // Put the blouse on by dragging it from beside her.
    const from = await pick('blouse'), target = await page.evaluate(() => { const t = rainBlouseStudy.projection(); return { x: t.x, y: t.y - 2.1 * 148 * t.scale }; });
    const centre = await page.evaluate(() => rainBlouseStudy.garmentCentre('blouse'));
    await drag(from, { x: from.x + target.x - centre.x, y: from.y + target.y - centre.y });
    assert.equal((await state()).worn.blouse, true, 'dragging the blouse onto her puts it on'); assert.match(await status(), /Short-sleeved blouse put on/);
    const worn = await state();
    close(worn.items[BLOUSE].x, 0, 1e-12, 'blouse centred on her'); assert.deepEqual(worn.items[BLOUSE], initial.items[BLOUSE], 'the blouse itself is unchanged by wearing it');

    /** Both arms and the waist, in one place. */
    async function fit(label, { centred, even = .03 }) {
      const r = await inspect();
      // Each arm leaves through its sleeve above the elbow: some upper arm shows, the whole elbow shows,
      // and no forearm is behind the blouse (as much shows as with no top at all).
      for (const side of ['left', 'right']) {
        assert(r.showing[side].upperArmCm2 > .5 && r.showing[side].upperArmCm2 < bare.showing[side].upperArmCm2 - 2, `${label}: the ${side} sleeve covers part of the upper arm (${r.showing[side].upperArmCm2} cm²)`);
        assert.equal(r.showing[side].elbowCm2, bare.showing[side].elbowCm2, `${label}: ${side} elbow clear of the sleeve`);
        assert.equal(r.showing[side].forearmCm2, bare.showing[side].forearmCm2, `${label}: ${side} forearm clear of the blouse`);
      }
      close(r.showing.left.upperArmCm2, r.showing.right.upperArmCm2, .1, `${label}: sleeves match`);
      assert(r.gripFromHandPx < 1e-6, `${label}: the umbrella grip is in her hand`);
      assert.deepEqual(r.grip, start.grip, `${label}: the grip has not moved`);
      close(r.tops.blouse.upperEdge, 1, 1e-6, `${label}: neckline height`);
      assert(r.tops.blouse.hem < -.015 - .03, `${label}: the hem overlaps the skirt`);
      assert.equal(r.skirtCentred, centred);
      const w = r.waistbandBeyondHem;
      if (centred) assert(w.left >= 0 && w.right >= 0 && w.left <= .07 && w.right <= .07 && Math.abs(w.left - w.right) <= even, `${label}: an even waistband reveal ${JSON.stringify(w)}`);
      else assert(w.right >= .12 && w.left < 0, `${label}: the scene's skirt placement shows a corner on one side ${JSON.stringify(w)}`);
      return r;
    }
    const report = {};
    report.openingClosed = await fit('opening, closed', { centred: false }); await photo('03-blouse-opening-closed');
    await button('Open umbrella').click(); report.openingOpen = await fit('opening, open', { centred: false }); await photo('04-blouse-opening-open');
    await button('Approach the doorway').click(); report.doorOpen = await fit('doorway, open', { centred: false }); await photo('05-blouse-doorway-open');
    assert(await pick('blouse') && await pick('umbrella') && await pick('doll'), 'still reachable at the doorway');
    await button('Close umbrella').click(); report.doorClosed = await fit('doorway, closed', { centred: false }); await photo('06-blouse-doorway-closed');
    await button('Back to the pavement').click();

    // The one waist correction: an explicit button, one Undo step, and back again. Only the skirt's sideways place changes.
    const beforeFit = await state(); await button('Centre the skirt’s waistband').click();
    const centredState = await state(); close(centredState.items[0].x, beforeFit.items[0].x - .123, 1e-12, 'skirt slides 0.123');
    assert.deepEqual({ ...centredState.items[0], x: 0 }, { ...beforeFit.items[0], x: 0 }); assert.deepEqual(centredState.items.slice(1), beforeFit.items.slice(1)); assert.deepEqual(centredState.doll, beforeFit.doll);
    report.centred = await fit('centred waistband, closed', { centred: true }); await photo('07-blouse-centred-waistband');
    await button('Undo').click(); assert.deepEqual(await state(), beforeFit);
    await button('Centre the skirt’s waistband').click(); await button('Skirt back where the scene placed it').click(); assert.deepEqual((await state()).items, beforeFit.items);
    await button('Centre the skirt’s waistband').click();
    // With the blouse removed the same correction centres the waistband under her card.
    await choose('blouse'); await button('Lay beside her').click(); await photo('08-centred-no-top'); await button('Undo').click();

    // Take the blouse off and put it back: drag off, selector on; Undo walks back through both.
    const dressed = await state(), sh = await pick('blouse'); await drag(sh, { x: 1040, y: 420 }); assert.equal((await state()).worn.blouse, false);
    await choose('blouse'); await button('Put on').click(); const again = await state(); assert.equal(again.worn.blouse, true); assert.deepEqual(again.items, dressed.items);
    await fit('after off and on', { centred: true });
    await button('Undo').click(); assert.equal((await state()).worn.blouse, false); await button('Undo').click(); assert.deepEqual(await state(), dressed);

    // Refold. The table opens on the blouse, not the camp shirt.
    const table = page.frameLocator('.refold-table iframe');
    const refold = async title => { await button('Paper, pattern & Refold').click(); await table.getByLabel('Folding steps').waitFor(); await button('Fold and return').waitFor(); assert.equal(await page.locator('#refold-title').textContent(), title); };
    const returned = async () => { await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' }); };
    await choose('blouse'); const before = await state();
    await refold('Refold this short-sleeved blouse');
    assert.equal(await table.getByLabel('Garment design', { exact: true }).evaluate(s => s.selectedOptions[0].textContent), 'Short-sleeved blouse study');
    assert.equal(await page.locator('.refold-table iframe').evaluate(f => new URL(f.src).searchParams.get('design')), 'blouse');
    assert.equal(await page.locator('.refold-table iframe').evaluate(f => f.contentWindow.paperCouture.controller.count), 10, 'its own ten folding steps');
    // Cancel discards a paper change.
    await table.getByRole('radio', { name: 'Oat linen', exact: true }).click(); await button('Cancel refold').click(); assert.deepEqual(await state(), before);
    // Unchanged Refold returns the same blouse exactly: no history entry, nothing rewritten.
    await refold('Refold this short-sleeved blouse'); await returned(); assert.deepEqual(await state(), before, 'an unchanged Refold reproduces the blouse');
    // Changed Refold: another paper. Still a blouse, same place, size and fit; Undo restores the first.
    await refold('Refold this short-sleeved blouse'); await table.getByRole('radio', { name: 'Oat linen', exact: true }).click(); await returned();
    const oat = await state();
    assert.deepEqual(oat.items[BLOUSE].foldRecipe, { design: 'blouse' }); assert.equal(oat.items[BLOUSE].title, 'Short-sleeved blouse · Oat linen');
    assert.notDeepEqual(oat.items[BLOUSE].snapshot.materials, before.items[BLOUSE].snapshot.materials);
    assert.deepEqual(oat.items[BLOUSE].snapshot.geometries.map(g => g.position), before.items[BLOUSE].snapshot.geometries.map(g => g.position), 'the same folded sheet in another paper');
    assert.deepEqual([oat.items[BLOUSE].x, oat.items[BLOUSE].y, oat.items[BLOUSE].paperSize], [before.items[BLOUSE].x, before.items[BLOUSE].y, before.items[BLOUSE].paperSize]);
    assert.deepEqual(oat.items.filter((_, i) => i !== BLOUSE), before.items.filter((_, i) => i !== BLOUSE)); assert.deepEqual(oat.worn, before.worn); assert.deepEqual(oat.doll, before.doll);
    await fit('Oat linen blouse', { centred: true }); await photo('09-blouse-oat-linen');
    await button('Undo').click(); assert.deepEqual(await state(), before);

    // Nearby paper sizes, with the neckline held. 20 and 23 cm are the documented limits.
    const sizes = {};
    for (const cm of [20, 22, 23]) {
      await choose('blouse'); await page.getByLabel('Paper square (cm)', { exact: true }).fill(String(cm)); await button('Apply paper size').click();
      assert.match(await status(), new RegExp(`fitted from a ${cm} cm square`));
      const s = await state(); assert.deepEqual(s.items[BLOUSE].foldRecipe, { design: 'blouse' }); assert.deepEqual(s.items[BLOUSE].paperSize, { sideCm: cm });
      // Away from 21 cm the hem crosses the skirt's sloping sides lower or higher, so the reveal is less even.
      const r = await fit(`${cm} cm`, { centred: true, even: .06 }); sizes[cm] = { showing: r.showing, hem: r.tops.blouse.hem, waistbandBeyondHem: r.waistbandBeyondHem }; await photo(`10-blouse-${cm}cm`);
      if (cm === 22) {
        // Refold at a changed size reproduces the blouse at that size, in place.
        await refold('Refold this short-sleeved blouse'); await returned(); const r2 = await state();
        assert.deepEqual(r2.items[BLOUSE].foldRecipe, { design: 'blouse' }); assert.deepEqual(r2.items[BLOUSE].paperSize, { sideCm: 22 });
        sameSnapshot(r2.items[BLOUSE].snapshot, s.items[BLOUSE].snapshot, 1e-9); close(r2.items[BLOUSE].y, s.items[BLOUSE].y, 1e-9, 'place kept'); close(r2.items[BLOUSE].x, s.items[BLOUSE].x, 1e-9, 'place kept');
        await fit('22 cm after Refold', { centred: true, even: .06 });
        await page.evaluate(() => document.getElementById('undo').disabled || document.getElementById('undo').click());
        if ((await state()).items[BLOUSE].paperSize.sideCm !== 21) await button('Undo').click();
      } else await button('Undo').click();
      assert.deepEqual((await state()).items[BLOUSE], before.items[BLOUSE], 'Undo restores the 21 cm blouse');
    }
    // Outside the limits the fit visibly fails, as documented: at 19 cm the hem no longer overlaps the skirt, at 24 cm a sleeve reaches the raised forearm.
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('19'); await button('Apply paper size').click(); assert((await inspect()).tops.blouse.hem > -.015 - .03); await button('Undo').click();
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('24'); await button('Apply paper size').click(); { const r = await inspect(); assert(r.showing.right.forearmCm2 < bare.showing.right.forearmCm2 || r.showing.right.upperArmCm2 <= .5); } await button('Undo').click();
    assert.deepEqual(await state(), before);

    // The camp shirt and the vest keep their own designs through the same editor.
    await choose('shirt'); await refold('Refold this camp-collar shirt'); assert.equal(await page.locator('.refold-table iframe').evaluate(f => new URL(f.src).searchParams.get('design')), 'camp-shirt'); await returned(); assert.deepEqual(await state(), before, 'the camp shirt is reproduced unchanged');
    await choose('blouse'); await button('Lay beside her').click(); await choose('vest'); await button('Put on').click();
    const vested = await state(), v = await inspect(); assert(v.gripFromHandPx < 1e-6); assert.equal(v.showing.right.forearmCm2, bare.showing.right.forearmCm2); assert.equal(v.showing.left.forearmCm2, bare.showing.left.forearmCm2); await photo('11-vest');
    await refold('Refold this lapel vest'); await returned(); const vestAgain = await state(); assert.deepEqual(vestAgain.items[VEST].foldRecipe, vested.items[VEST].foldRecipe); sameSnapshot(vestAgain.items[VEST].snapshot, vested.items[VEST].snapshot, 1e-9);
    while (!(await page.evaluate(() => document.getElementById('undo').disabled)) && JSON.stringify((await state()).worn) !== JSON.stringify(before.worn)) await button('Undo').click();
    assert.deepEqual((await state()).worn, before.worn);

    // Reload keeps the arrangement and its picture; the photograph is the canvas.
    await choose('blouse'); await page.getByLabel('Paper square (cm)', { exact: true }).fill('20.5'); await button('Apply paper size').click();
    const saved = await state(), image = await pixels(); await page.reload(); await ready();
    assert.deepEqual(await state(), saved); assert.equal(await pixels(), image); assert.deepEqual((await state()).items[BLOUSE].foldRecipe, { design: 'blouse' });
    await fit('after reload, 20.5 cm', { centred: true });
    const download = page.waitForEvent('download'); await button('Photograph').click(); const d = await download; await d.saveAs(path.join(out, 'download.png'));
    assert.equal(d.suggestedFilename(), 'rain-blouse-stage.png'); assert.equal(fs.readFileSync(path.join(out, 'download.png')).toString('base64'), (await pixels()).split(',')[1]);
    await button('Flat arrangement').click(); assert.deepEqual((await state()).items, saved.items); await button('Shallow stage').click();

    // A save whose blouse slot holds another design is not accepted in its place, and is left untouched.
    const key = await page.evaluate(() => rainBlouseStudy.saveKey), good = await page.evaluate(k => localStorage.getItem(k), key);
    const swapped = JSON.parse(good); swapped.items[BLOUSE] = { ...swapped.items[SHIRT], id: swapped.items[BLOUSE].id }; const bad = JSON.stringify(swapped);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, bad]); await page.reload(); await ready();
    assert.match(await status(), /could not be read and has been left untouched/); assert.deepEqual((await state()).items[BLOUSE].foldRecipe, { design: 'blouse' });
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), bad);
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, good]); await page.reload(); await ready(); assert.deepEqual(await state(), saved);

    // Restore opening returns the original outfit; Undo brings the arrangement back.
    await button('Restore opening').click(); assert.deepEqual(await state(), initial); await photo('12-restored-opening'); await button('Undo').click(); assert.deepEqual(await state(), saved);

    // The waistband button's offset belongs to the opening skirt. It never promises to centre another one.
    const fitLabel = () => page.locator('#fit').textContent(), SKIRT = 0;
    await button('Restore opening').click(); assert.equal(await fitLabel(), 'Centre the skirt’s waistband');
    await page.locator('#fit').click(); { const r = await inspect(); assert.equal(r.skirtCentred, true); assert.equal(r.openingSkirt, true); } assert.equal(await fitLabel(), 'Skirt back where the scene placed it');
    // Resize a centred skirt. It stays where it was slid, but is no longer called centred. The save reloads as it is, with no recentring.
    await choose('skirt'); await page.getByLabel('Paper square (cm)', { exact: true }).fill('22'); await button('Apply paper size').click();
    const slidResized = await state(); close(slidResized.items[SKIRT].x, initial.items[SKIRT].x - .123, 1e-12, 'a resize keeps the skirt where it was slid');
    { const r = await inspect(); assert.equal(r.skirtSlid, true); assert.equal(r.skirtCentred, false); assert.equal(r.openingSkirt, false); }
    await page.reload(); await ready(); assert.deepEqual(await state(), slidResized, 'the saved arrangement is kept as it was'); assert.equal((await inspect()).skirtCentred, false);
    // The button can still put it back, which is true of any skirt; that is one Undo step.
    assert.equal(await fitLabel(), 'Skirt back where the scene placed it'); await page.locator('#fit').click();
    const placedResized = await state(); close(placedResized.items[SKIRT].x, initial.items[SKIRT].x, 1e-12, 'back at the scene\'s place'); assert.equal(placedResized.items[SKIRT].paperSize.sideCm, 22);
    // From there it offers nothing it cannot keep: the label says so, a press explains and changes nothing, and no Undo step is made.
    assert.equal(await fitLabel(), 'Waistband offset: opening skirt only'); await page.locator('#fit').click();
    assert.match(await status(), /^Not moved\. The 1\.2 cm offset was measured on the opening skirt/); assert.deepEqual(await state(), placedResized);
    await button('Undo').click(); assert.deepEqual(await state(), slidResized, 'one Undo returns the slid skirt, not an empty step');
    // Refolded with the opposite wrap, the waistband is on her other side: the same.
    await button('Restore opening').click(); await choose('skirt'); await refold('Refold this skirt');
    await page.getByLabel('Jump to a fold choice', { exact: true }).selectOption('wrap'); await table.getByRole('button', { name: 'Opposite wrap', exact: true }).click(); await returned();
    const opposite = await state(); assert.equal(opposite.items[SKIRT].foldRecipe.wrap, 'opposite'); assert.equal(await fitLabel(), 'Waistband offset: opening skirt only');
    await page.locator('#fit').click(); assert.deepEqual(await state(), opposite); assert.equal((await inspect()).skirtCentred, false);
    // A new paper alone keeps the fold and the square, so the measured offset still applies.
    await button('Undo').click(); await choose('skirt'); await refold('Refold this skirt'); await table.getByRole('radio', { name: 'Slate grain', exact: true }).click(); await returned();
    assert.equal((await state()).items[SKIRT].snapshot.materials.find(m => m.paper?.side === 'front').paper.id, 'slate-grain'); assert.equal(await fitLabel(), 'Centre the skirt’s waistband');
    await page.locator('#fit').click(); assert.equal((await inspect()).skirtCentred, true); await button('Undo').click(); await button('Undo').click();

    // Narrow layouts keep both scene buttons usable.
    for (const viewport of [{ width: 1024, height: 1366 }, { width: 820, height: 1180 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
      await page.setViewportSize(viewport); assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${viewport.width}`);
      for (const id of ['umbrella', 'fit']) { await page.locator('#' + id).scrollIntoViewIfNeeded(); assert((await page.locator('#' + id).boundingBox()).height >= 44, `${id} is a 44 px target at ${viewport.width}`); }
    }
    await page.setViewportSize({ width: 1440, height: 1100 });

    // The folding table folds the blouse as its own design from a link; the general chooser does not list it.
    await page.goto(new URL('index.html?design=blouse&paper=slate-grain&step=0', base).href); await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
    assert.equal(await page.evaluate(() => paperCouture.controller.count), 10);
    assert.equal(await page.getByLabel('Garment design', { exact: true }).evaluate(s => `${s.value}|${s.selectedOptions[0].textContent}`), 'blouse|Short-sleeved blouse study');
    assert.equal(await page.getByLabel('Garment design', { exact: true }).locator('option[value="camp-shirt"]').count(), 1);
    await page.goto(new URL('index.html?design=camp-shirt&paper=slate-grain&step=0', base).href); await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
    assert.equal(await page.evaluate(() => paperCouture.controller.count), 14); assert.equal(await page.getByLabel('Garment design', { exact: true }).locator('option[value="blouse"]').count(), 0, 'not offered in the general Design menu');

    assert.deepEqual(await page.evaluate(keys => Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])), Object.keys(others)), others, 'other saves untouched');
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ bareArms: bare.showing, campShirt: { showing: start.showing, waistbandBeyondHem: start.waistbandBeyondHem }, blouse: Object.fromEntries(Object.entries(report).map(([k, r]) => [k, { showing: r.showing, waistbandBeyondHem: r.waistbandBeyondHem, gripFromHandPx: r.gripFromHandPx }])), sizes,
      checks: 'original opening, drag on, off and on, both arms and waist at opening and doorway with the umbrella open and closed, waistband button, Cancel, unchanged and changed Refold, sizes 20/22/23 and the limits at 19/24, Refold after resize, the waistband button after a skirt resize, reload, opposite-wrap Refold and paper change, camp shirt and vest keep their designs, reload, photograph, rejected foreign save, Restore opening, Undo, narrow layouts, folding-table link, save isolation',
      limits: 'Chromium emulation of a production build. No device trial; nothing folded in paper.' }, null, 2));
    console.log('PASS rain blouse: original opening kept; the blouse stays a blouse through paper, size, Refold, Undo and reload; both arms leave through its sleeves and the grip stays in her hand at the opening and doorway, umbrella open and closed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
