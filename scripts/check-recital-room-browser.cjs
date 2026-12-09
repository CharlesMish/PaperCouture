/* Before the Recital: the waiting room, against a production build. Real
 * pointer, keyboard, button and touch input perform every change;
 * `recitalStudy` only observes. Run with BASE_URL, PLAYWRIGHT_MODULE and
 * CHROMIUM. Photographs and layout screenshots go to OUT_DIR. Tablet and phone
 * sizes and touch are Chromium emulation, not real devices. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/recital-room-check';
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
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(recitalStudy.getState())));
    const inspect = () => page.evaluate(() => recitalStudy.inspect());
    const pixels = () => page.locator('#garden').evaluate(c => c.toDataURL());
    const digest = async () => crypto.createHash('sha256').update(await pixels()).digest('hex');
    const point = async p => { const b = await page.locator('#garden').boundingBox(); return { x: b.x + p.x * b.width / 1200, y: b.y + p.y * b.height / 900 }; };
    const colours = pts => page.locator('#garden').evaluate((c, pts) => { const d = c.getContext('2d').getImageData(0, 0, 1200, 900).data; return pts.map(([x, y]) => [...d.slice((y * 1200 + x) * 4, (y * 1200 + x) * 4 + 4)].join()); }, pts);
    const photo = async name => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await pixels()).split(',')[1], 'base64'));
    /** A visible point of a piece: the doll's head, or any pickable pixel of a garment. */
    const pickPoint = part => page.evaluate(part => {
      if (part === 'doll') { const h = recitalStudy.head(); return recitalStudy.hit(h.x, h.y) === 'doll' ? h : null; }
      const r = recitalStudy.inspect().resting[part], c = r.worn ? recitalStudy.garmentCentre(part) : { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 };
      for (let rad = 0; rad < 260; rad += 5) for (let a = 0; a < 32; a++) {
        const x = c.x + Math.cos(a / 32 * Math.PI * 2) * rad, y = c.y + Math.sin(a / 32 * Math.PI * 2) * rad;
        if (recitalStudy.hit(x, y) === part) return { x, y };
      }
      return null;
    }, part);
    /** Every pickable point of a resting garment, on a 4 px grid. */
    const exposed = part => page.evaluate(part => {
      const r = recitalStudy.inspect().resting[part]; let n = 0;
      for (let y = Math.ceil(r.top); y < r.bottom; y += 4) for (let x = Math.ceil(r.left); x < r.right; x += 4) if (recitalStudy.hit(x, y) === part) n++;
      return n;
    }, part);
    const drag = async (from, to) => { assert(from, 'a drawn point is reachable'); const a = await point(from), b = await point(to);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up(); };
    const table = page.frameLocator('.refold-table iframe');
    const refold = async () => { await button('Paper, pattern & Refold').click(); await table.getByLabel('Folding steps').waitFor(); };
    const printTurn = async () => { await table.getByRole('button', { name: 'Position print', exact: true }).click(); await table.getByRole('button', { name: 'One turn', exact: true }).click(); await table.getByRole('button', { name: 'Done', exact: true }).click(); };
    const onSeat = async part => { const i = await inspect(), r = i.resting[part]; return !r.worn && Math.abs(r.bottom - i.room.seatFront) < 1e-6 && r.left >= i.room.benchL - 1e-6 && r.right <= i.room.benchR + 1e-6; };

    // Unrelated saves exist before the study opens and must stay untouched.
    await page.goto(new URL('studies/index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'preserve-this-old-board', 'paper-couture:pavilion-study:1': 'pavilion-save-untouched',
      'paper-couture:gate-study:1': 'gate-save-untouched', 'paper-couture:rain-doorway-stage:1': 'rain-save-untouched', 'recital-unrelated-setting': 'untouched' };
    await page.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.getByRole('link', { name: 'Try the waiting room', exact: true }).click();
    await page.waitForFunction(() => window.recitalStudy);
    assert.equal(await page.evaluate(() => recitalStudy.saveKey), 'paper-couture:recital-room-study:1');

    // Opening: gown worn, coat resting on the bench against its backrest.
    const initial = await state(), opened = await inspect();
    assert.deepEqual(initial.worn, { gown: true, coat: false });
    assert.equal(initial.items[0].foldRecipe.gown, 'print'); assert.equal(initial.items[1].foldRecipe.coat, 'print');
    assert.ok(await onSeat('coat'), 'the coat rests on the seat');
    // One scale and ground line: her figure is the lab's 1.75 m module; her sole is on the floor.
    assert.ok(Math.abs(opened.pxPerMetre - 148 * 3.375 / 1.75) < 1e-9);
    assert.ok(Math.abs(opened.soleY - opened.groundY) < 1e-6, 'her sole stands on the room floor');
    assert.ok(Math.abs(opened.placement.y + opened.nook.groundY * opened.placement.k - opened.groundY) < 1e-6, 'room on the same ground line');
    assert.ok(opened.crownM > 1.8 && opened.crownM < 1.86, 'with her bun she stands about 1.83 m, as in the lab');
    // The ticket: on the wall right of the window, clear of her, and its words outside the picture.
    const ticket = opened.ticket;
    assert.ok(ticket.x >= opened.room.windowR && ticket.x + ticket.w < opened.dollBox.minX + 60, 'ticket beside the window, clear of her');
    assert.equal(await page.locator('#ticket-words').textContent(), 'Pinned on the wall beside the window: her recital ticket. It reads “Evening recital.” “Admit one.”');
    assert.match(await page.locator('#garden').getAttribute('aria-label'), /Evening recital\. Admit one\./);
    assert.equal(await page.locator('#garden').getAttribute('aria-describedby'), 'instructions ticket-words');
    // The doll dominates: taller than everything resting, centred right of the bench.
    assert.ok(opened.dollBox.maxY - opened.dollBox.minY > 1.5 * (opened.resting.coat.bottom - opened.resting.coat.top));
    report.scale = { pxPerMetre: +opened.pxPerMetre.toFixed(1), crownWithBunM: +opened.crownM.toFixed(3), bench: opened.benchM,
      ticketPx: { w: Math.round(ticket.w), h: Math.round(ticket.h) } };
    await photo('compare-1-gown-coat-beside-her');

    // The four decisions, by the decision button.
    const hungAtClip = async () => { const i = await inspect(); return i.gownHung && Math.abs(i.gownEdge.x - i.clip.x) < 1e-6 && Math.abs(i.gownEdge.y - i.clip.y) < 1e-6; };
    const sequence = [['Coat over the gown', { gown: true, coat: true }, 'compare-2-coat-over-gown'], ['Coat alone', { gown: false, coat: true }, 'compare-3-gown-alone-on-clip'],
      ['Both set aside', { gown: false, coat: false }, 'compare-4-both-set-aside'], ['Gown, coat beside her', { gown: true, coat: false }, null]];
    for (const [name, worn, shot] of sequence) {
      assert.equal(await button('Next: ' + name.toLowerCase()).count(), 1);
      await page.locator('#decision').click();
      const s = await state(); assert.deepEqual(s.worn, worn, name); assert.equal(await page.locator('#status').textContent(), name + '.');
      if (!worn.coat) assert.ok(await onSeat('coat'), `the coat rests on the seat in "${name}"`);
      if (!worn.gown) assert.ok(await hungAtClip(), `the gown hangs by its upper edge from the clip in "${name}"`);
      if (worn.coat) { const fit = (await inspect()).coatFit; assert.ok(Math.abs(fit.x) < 1e-6 && Math.abs(fit.y - .0738) < .002, 'the coat fits at her neck'); }
      if (shot) await photo(shot);
      if (name === 'Coat alone') {
        const i = await inspect(), g = i.resting.gown;
        assert.ok(g.right < i.room.windowL && g.left >= i.room.benchL, 'hung above the bench, clear of the window');
        report.gownAlone = { clipM: +((i.groundY - i.clip.y) / i.pxPerMetre).toFixed(2), hemAboveRailM: +((i.room.backTop - g.bottom) / i.pxPerMetre).toFixed(3), exposedPoints: await exposed('gown') };
        assert.ok(report.gownAlone.hemAboveRailM > 0, 'at 24 cm the hem clears the back rail');
        assert.match(await page.locator('#garden').getAttribute('aria-label'), /gown hangs from a clip on the wall above the bench/);
      }
      if (name === 'Both set aside') {
        const r = (await inspect()).resting;
        report.bothSetAside = { gownShownAboveCoatM: +((r.coat.top - r.gown.top) / opened.pxPerMetre).toFixed(2), gownExposedPoints: await exposed('gown'), coatExposedPoints: await exposed('coat') };
        assert.ok(report.bothSetAside.gownExposedPoints > 400 && report.bothSetAside.coatExposedPoints > 400, 'each keeps an exposed edge to pick');
        // The clip's jaw and the seat edge take the press where they cover paper.
        const clipBlocks = await page.evaluate(() => { const c = recitalStudy.inspect().clip; let n = 0; for (let dx = -8; dx <= 8; dx += 2) for (let dy = 2; dy <= 9; dy += 2) { if (recitalStudy.hit(c.x + dx, c.y + dy) === 'gown') return -1; n++; } return n; });
        assert.ok(clipBlocks > 0, 'the clip jaw over the gown never picks it');
        const seatHits = await page.evaluate(() => { const i = recitalStudy.inspect(); let blocked = 0; for (let x = Math.ceil(i.resting.coat.left) + 2; x < i.resting.coat.right; x += 6) { const y = i.room.seatTop + 2; if (recitalStudy.occludes(x, y)) { blocked++; if (recitalStudy.hit(x, y)) return -1; } } return blocked; });
        assert.ok(seatHits > 20, 'the seat edge covers the coat hem and never picks it');
        // The selector reaches each, and an exposed edge picks each by hand.
        await choose('gown'); await button('Put on').click(); assert.equal((await state()).worn.gown, true); await button('Undo').click();
        await choose('coat'); await button('Put on').click(); assert.equal((await state()).worn.coat, true); await button('Undo').click();
        assert(await pickPoint('gown'), 'the gown has a pickable exposed edge'); assert(await pickPoint('coat'));

        // A resized gown keeps its grip; its hem drops behind the bench back, which covers it.
        await choose('gown'); const beforeGown = await state(), gownImage = await digest();
        await page.getByLabel('Paper square (cm)', { exact: true }).fill('28'); await button('Apply paper size').click();
        assert.equal((await state()).items[0].paperSize.sideCm, 28); assert.ok(await hungAtClip(), 'the 28 cm gown is held at the same grip');
        const big = await inspect();
        assert.ok(big.resting.gown.bottom > big.room.backTop, 'its hem now hangs behind the bench back');
        const behind = big.benchOverGown; assert.ok(behind.length > 20, 'the bench back stands over the longer hem');
        assert.equal(await page.evaluate(pts => pts.filter(([x, y]) => recitalStudy.hit(x, y) === 'gown').length, behind), 0, 'covered hem never picks');
        const withGown = await colours(behind); await photo('compare-5-gown-resized-28cm');
        report.resizedGown = { cm: 28, hemBehindRailM: +((big.resting.gown.bottom - big.room.backTop) / big.pxPerMetre).toFixed(3), benchOverGownPoints: behind.length };
        await choose('gown'); await button('Put on').click();
        assert.deepEqual(await colours(behind), withGown, 'those pixels are the bench back itself, drawn over the gown');
        await button('Undo').click(); await button('Undo').click(); assert.deepEqual(await state(), beforeGown); assert.equal(await digest(), gownImage);

      }
    }
    assert.deepEqual(await state(), initial, 'the decisions come back round to the opening');

    // Dress by hand: drag the coat from the bench to her shoulders, and back onto the bench.
    await page.locator('#decision').click(); const target = await page.evaluate(() => recitalStudy.garmentCentre('coat')); await button('Undo').click();
    const grip = await pickPoint('coat'), at = (await state()).loose.coat;
    await drag(grip, { x: grip.x + target.x - at.x, y: grip.y + target.y - at.y });
    assert.equal((await state()).worn.coat, true, 'a drag puts the coat on over the gown');
    const worn = await pickPoint('coat'); await drag(worn, { x: 300, y: 560 });
    assert.equal((await state()).worn.coat, false); assert.ok(await onSeat('coat'), 'dropped over the bench, the coat rests on its seat');
    assert.match(await page.locator('#status').textContent(), /rests on the bench/);
    await button('Undo').click(); await button('Undo').click(); assert.deepEqual(await state(), initial);
    // Take the gown off by hand: released with its strap near the clip, it hangs there.
    // Aim 30 px right and 25 px below its hanging place (within the clip's 90 px reach).
    const hangAt = initial.loose.gown, wornCentre = await page.evaluate(() => recitalStudy.garmentCentre('gown')), gownGrip = await pickPoint('gown');
    await drag(gownGrip, { x: gownGrip.x + hangAt.x + 30 - wornCentre.x, y: gownGrip.y + hangAt.y + 25 - wornCentre.y });
    assert.equal((await state()).worn.gown, false); assert.ok(await hungAtClip(), 'released near the clip, the gown hangs from it');
    assert.match(await page.locator('#status').textContent(), /hangs from the wall clip/);
    await button('Undo').click(); assert.deepEqual(await state(), initial);

    // Walk her by the head to the wall return; the return covers her, and covered pixels pick nothing.
    await page.locator('#decision').click(); // coat over gown, for her widest outline
    const head = await pickPoint('doll'); await drag(head, { x: head.x + 400, y: head.y });
    const atReturn = await inspect(); assert.equal(atReturn.walk[1], (await state()).doll.x, 'she stops partly behind the return');
    const sampled = await page.evaluate(box => {
      const covered = [], seen = [];
      for (let y = Math.ceil(box.minY); y < box.maxY; y += 3) for (let x = Math.ceil(box.minX); x < Math.min(box.maxX, 1199); x += 3) {
        let solid = true; for (let dy = -2; dy <= 2 && solid; dy++) for (let dx = -2; dx <= 2; dx++) if (!recitalStudy.occludes(x + dx, y + dy)) { solid = false; break; }
        if (solid) covered.push([x, y]); else if (!recitalStudy.occludes(x, y) && recitalStudy.hit(x, y)) seen.push([x, y]);
      }
      return { covered, seen: seen.length, picks: covered.filter(([x, y]) => recitalStudy.hit(x, y) !== undefined).length };
    }, atReturn.dollBox);
    assert.ok(sampled.covered.length > 40, 'the wall return stands over part of her'); assert.equal(sampled.picks, 0); assert.ok(sampled.seen > 1000);
    const withHer = await colours(sampled.covered); await photo('return-covers-her');
    // The selector still reaches the coat behind the return.
    await choose('coat'); await button('Lay beside her').click(); assert.equal((await state()).worn.coat, false); assert.ok(await onSeat('coat'));
    await button('Undo').click(); assert.equal((await state()).worn.coat, true);
    await choose('doll'); await button('Beside the bench').click();
    assert.deepEqual(await colours(sampled.covered), withHer, 'the covered pixels are the return itself, drawn over her');
    const near = await inspect(); assert.ok(near.dollBox.minX >= near.room.benchR + .05 * near.pxPerMetre - 1e-6, 'beside the bench, clear of it');
    report.walk = { nearX: Math.round(near.walk[0]), returnX: Math.round(atReturn.walk[1]), coveredPoints: sampled.covered.length };
    await button('By the quiet wall').click();

    // Coat alone, then a modest resize of the coat and a print Refold of the resting gown.
    await page.locator('#decision').click(); assert.deepEqual((await state()).worn, { gown: false, coat: true });
    await choose('coat'); const beforeResize = await state(), beforeImage = await digest();
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('26'); await button('Apply paper size').click();
    const resized = await state(); assert.equal(resized.items[1].paperSize.sideCm, 26); assert.deepEqual(resized.worn, beforeResize.worn); assert.deepEqual(resized.items[0], beforeResize.items[0]);
    assert.equal(resized.items[1].foldRecipe.coat, 'print', 'the coat keeps its print recipe');
    assert.notEqual(await digest(), beforeImage);
    await button('Undo').click(); assert.deepEqual(await state(), beforeResize); assert.equal(await digest(), beforeImage);
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('26'); await button('Apply paper size').click();
    const resizedImage = await digest(), resizedState = await state();
    await choose('gown'); await refold(); await printTurn(); await button('Cancel refold').click();
    assert.deepEqual(await state(), resizedState, 'Cancel keeps the room as it was'); assert.equal(await digest(), resizedImage);
    await refold(); await printTurn(); await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    const refolded = await state();
    assert.notDeepEqual(refolded.items[0].snapshot, resizedState.items[0].snapshot, 'the gown print turned');
    assert.equal(refolded.items[0].foldRecipe.design, 'gown'); assert.deepEqual(refolded.worn, resizedState.worn);
    assert.ok(await hungAtClip(), 'the refolded gown still hangs from the clip');
    const refoldedImage = await digest();
    await button('Undo').click(); assert.deepEqual(await state(), resizedState); assert.equal(await digest(), resizedImage);
    await refold(); await printTurn(); await button('Fold and return').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual(await state(), refolded); assert.equal(await digest(), refoldedImage);
    // Both off after play: the refolded gown on its clip, the resized coat on the bench.
    await page.locator('#decision').click(); assert.deepEqual((await state()).worn, { gown: false, coat: false });
    assert.ok(await hungAtClip() && await onSeat('coat')); assert.ok(await exposed('gown') > 100, 'the refolded gown still shows an edge');
    await page.locator('#decision').click(); await page.locator('#decision').click(); // back to coat over the gown
    assert.deepEqual((await state()).worn, { gown: true, coat: true });
    report.afterPlay = { coatCm: 26, gownPrintTurned: true, decision: 'coat over the gown' };

    // Pointer cancellation is not a saved move.
    const beforeCancel = await state(); const hp = await point(await pickPoint('doll'));
    await page.mouse.move(hp.x, hp.y); await page.mouse.down(); await page.mouse.move(hp.x - 60, hp.y, { steps: 4 });
    await page.locator('#garden').press('Escape'); await page.mouse.up();
    assert.deepEqual(await state(), beforeCancel);

    // Reload is exact; the photograph is the displayed picture.
    await photo('after-play-stage');
    const saved = await state(), png = await pixels();
    await page.reload(); await page.waitForFunction(() => window.recitalStudy);
    assert.deepEqual(await state(), saved); assert.equal(await pixels(), png, 'reload renders identically');
    const pending = page.waitForEvent('download'); await button('Photograph').click(); const dl = await pending;
    const file = path.join(out, 'download.png'); await dl.saveAs(file); const bytes = fs.readFileSync(file);
    assert.equal(dl.suggestedFilename(), 'recital-waiting-room-stage.png');
    assert.equal(bytes.readUInt32BE(16), 1200); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(bytes.toString('base64'), png.split(',')[1], 'download is the displayed photograph');
    await button('Flat arrangement').click(); await photo('after-play-flat');
    assert.equal(await page.evaluate(() => recitalStudy.occludes(1140, 500)), false, 'nothing covers her in the flat view');
    await button('Shallow stage').click();
    const storage = await page.evaluate(o => Object.fromEntries(Object.keys(o).map(k => [k, localStorage.getItem(k)])), others);
    assert.deepEqual(storage, others, 'pinboard, pavilion, gate, rain and unrelated saves are untouched');

    // Attachment through large size changes, with Undo and reload. The clip's
    // 90 px reach is for drags; a resize or Refold keeps whatever support the
    // garment already had.
    await button('Restore opening').click(); await page.locator('#decision').click(); await page.locator('#decision').click(); await page.locator('#decision').click();
    assert.deepEqual((await state()).worn, { gown: false, coat: false }); assert.ok(await hungAtClip() && await onSeat('coat'));
    const sizeTo = async (part, cm) => { await choose(part); await page.getByLabel('Paper square (cm)', { exact: true }).fill(String(cm)); await button('Apply paper size').click(); };
    report.attachment = {};
    for (const cm of [8, 30]) {
      const base = await state(), baseImage = await digest();
      await sizeTo('gown', cm);
      assert.ok(await hungAtClip(), `a ${cm} cm gown keeps its grip on the clip`);
      assert.equal((await state()).items[0].paperSize.sideCm, cm);
      await button('Undo').click(); assert.deepEqual(await state(), base); assert.equal(await digest(), baseImage, `${cm} cm: Undo restores the gown exactly`);
      await sizeTo('gown', cm); const saved = await state(), png = await pixels();
      await page.reload(); await page.waitForFunction(() => window.recitalStudy);
      assert.deepEqual(await state(), saved); assert.equal(await pixels(), png, `${cm} cm: reload renders it identically`); assert.ok(await hungAtClip(), `${cm} cm: still hung after reload`);
      const g = (await inspect()).resting.gown;
      report.attachment[`${cm}cm`] = { heldAtClip: true, hemAboveFloorM: +((opened.groundY - g.bottom) / opened.pxPerMetre).toFixed(2) };
      await photo(`attachment-gown-${cm}cm`);
      await sizeTo('gown', 24); assert.ok(await hungAtClip(), 'back to 24 cm, still on the clip');
    }
    // A coat resting on the bench stays seated through a large change.
    await sizeTo('coat', 30); assert.ok(await onSeat('coat'), 'a 30 cm coat still rests on the seat');
    await sizeTo('coat', 24); assert.ok(await onSeat('coat'));
    // A gown released away from the clip is free, and a resize does not pull it onto the clip.
    const freeGrip = await pickPoint('gown'); await drag(freeGrip, { x: freeGrip.x + 360, y: freeGrip.y + 60 });
    assert.equal((await inspect()).gownHung, false, 'released far away, the gown is free');
    const free = (await state()).loose.gown;
    await sizeTo('gown', 30); assert.equal((await inspect()).gownHung, false, 'a free gown stays free when resized'); assert.deepEqual((await state()).loose.gown, free, 'and keeps its place');
    await button('Undo').click(); await button('Undo').click(); assert.ok(await hungAtClip(), 'Undo returns it to the clip');
    // A worn gown resized and then laid aside by the selector goes to the clip at its new size.
    await choose('gown'); await button('Put on').click(); await sizeTo('gown', 8); await choose('gown'); await button('Lay beside her').click();
    assert.ok(await hungAtClip(), 'a gown resized while worn and then laid aside hangs at its new size');

    // Tablet-size touch emulation: a finger walks her toward the bench.
    await page.setViewportSize({ width: 1024, height: 1366 }); await button('Restore opening').click();
    await page.locator('#garden').scrollIntoViewIfNeeded(); const th = await point(await pickPoint('doll'));
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 7, radiusY: 7, force: 1, id: 1 }] });
    const startX = (await state()).doll.x;
    await touch('touchStart', th.x, th.y); for (let i = 1; i <= 8; i++) await touch('touchMove', th.x - i * 12, th.y); await touch('touchEnd');
    assert.ok((await state()).doll.x < startX - 50, 'a finger drag walks her');
    await page.screenshot({ path: path.join(out, 'tablet-1024x1366.png'), fullPage: true });
    await page.setViewportSize({ width: 820, height: 1180 }); await page.screenshot({ path: path.join(out, 'tablet-820x1180.png'), fullPage: true });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no tablet horizontal overflow');
    // Narrow phones: no overflow, 44 px controls, and the ticket's words as readable text.
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no phone horizontal overflow');
    for (const b of await page.locator('button:visible').all()) assert((await b.boundingBox()).height >= 44, 'controls at least 44 CSS pixels tall');
    const words = await page.locator('#ticket-words').evaluate(e => ({ size: parseFloat(getComputedStyle(e).fontSize), visible: e.getBoundingClientRect().height > 0 }));
    assert.ok(words.visible && words.size >= 13, 'the ticket words read as text on a phone');
    const drawnTicket = await page.evaluate(() => { const c = document.getElementById('garden'), t = recitalStudy.inspect().ticket; return t.w * c.getBoundingClientRect().width / 1200; });
    report.phone = { ticketDrawnCssPx: Math.round(drawnTicket), ticketTextPx: words.size };
    await page.screenshot({ path: path.join(out, 'phone-390x844.png'), fullPage: true });
    await choose('gown'); await refold();
    assert(await button('Fold and return').isVisible()); assert((await button('Fold and return').boundingBox()).height >= 44);
    await page.screenshot({ path: path.join(out, 'phone-refold.png') });
    await button('Cancel refold').click();
    await page.setViewportSize({ width: 320, height: 640 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow at 320px');

    // A newer save in another tab is never overwritten; a malformed one is left alone.
    await page.evaluate(() => localStorage.setItem(recitalStudy.saveKey, 'newer-tab-save'));
    await choose('doll'); await button('By the quiet wall').click();
    assert.equal(await page.evaluate(() => localStorage.getItem(recitalStudy.saveKey)), 'newer-tab-save');
    await page.evaluate(() => localStorage.setItem(recitalStudy.saveKey, JSON.stringify({ version: 999 })));
    await page.reload(); await page.waitForFunction(() => window.recitalStudy);
    assert.deepEqual(await state(), initial, 'an unreadable save opens the opening without a write');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(recitalStudy.saveKey)).version), 999);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    console.log('PASS recital room: one scale and floor, ticket beside the window with its words as text, four clothing decisions, gown hung by its upper edge from the wall clip and coat resting on the bench with exposed edges, a 28 cm gown keeping its grip behind the bench back, attachment kept through 8 and 30 cm resizes with Undo and reload, coat dressed and rested by drag, return occlusion agrees with picking, selector behind the return, coat resize and gown print Refold with Cancel and Undo, cancellation, exact reload and photograph, isolated saves, tablet touch emulation, 390/320px phone layout.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
