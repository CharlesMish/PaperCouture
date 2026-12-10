/* Plum Blossom at the garden gate, against a production build. Real pointer,
 * keyboard and touch input perform every change; `gateStudy` only observes.
 * Run with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM. Photographs and layout
 * screenshots go to OUT_DIR. Tablet and phone sizes are Chromium emulation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/gate-check';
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
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(gateStudy.getState())));
    const inspect = () => page.evaluate(() => gateStudy.inspect());
    const pixels = () => page.locator('#garden').evaluate(c => c.toDataURL());
    const digest = async () => crypto.createHash('sha256').update(await pixels()).digest('hex');
    const point = async p => { const b = await page.locator('#garden').boundingBox(); return { x: b.x + p.x * b.width / 1200, y: b.y + p.y * b.height / 900 }; };
    const pickPoint = part => page.evaluate(part => {
      const c = part === 'doll' ? gateStudy.head() : gateStudy.garmentCentre(part);
      for (let r = 0; r < 220; r += 6) for (let a = 0; a < 24; a++) {
        const x = c.x + Math.cos(a / 24 * Math.PI * 2) * r, y = c.y + Math.sin(a / 24 * Math.PI * 2) * r;
        if (gateStudy.hit(x, y) === part) return { x, y };
      }
      return null;
    }, part);
    const drag = async (from, to) => { assert(from, 'a drawn point is reachable'); const a = await point(from), b = await point(to);
      await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up(); };
    const photo = async name => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await pixels()).split(',')[1], 'base64'));
    const refold = async () => { await button('Paper, pattern & Refold').click(); await page.frameLocator('.refold-table iframe').getByLabel('Folding steps').waitFor(); };
    const table = page.frameLocator('.refold-table iframe');

    // Other saves exist before the gate is ever opened, and must stay as they are.
    await page.goto(new URL('studies/index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'preserve-this-old-board', 'paper-couture:pavilion-study:1': 'pavilion-save-untouched', 'gate-unrelated-setting': 'untouched' };
    await page.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.getByRole('link', { name: 'Try the garden gate', exact: true }).click();
    await page.waitForFunction(() => window.gateStudy);

    // Opening: tucked top and blossom skirt on, capelet beside her, slightly in front of the entrance.
    const initial = await state(), opened = await inspect();
    assert.deepEqual(initial.worn, { top: true, skirt: true, capelet: false });
    assert.equal(opened.side, -1, 'she starts on the path in front of the gate');
    assert.equal(initial.doll.x, opened.gateX, 'in front of the opening');
    assert.equal(gateKey(await page.evaluate(() => gateStudy.saveKey)), true);
    // One scale and one ground line: at the gate plane her 1.75 m module is the gate's metre.
    const fig = opened.figure, perUnit = 148 / (1 + .14 * opened.gateDepth);
    assert.ok(Math.abs((fig.crown - fig.sole) * perUnit - 1.75 * opened.pxPerMetreAtGate) < 1e-6, 'doll and gate share a scale');
    assert.ok(Math.abs(opened.placement.y + opened.registration.groundY * opened.placement.k - opened.groundAtGate) < 1e-6, 'gate stands on its ground line');
    assert.ok(Math.abs(opened.soleY - opened.groundAtDoll) < 1e-6, 'her sole stands on the ground where she is');
    assert.ok(Math.abs(opened.openingM - 1.45) < 1e-4 && Math.abs(opened.clearHeightM - 2.15) < 1e-4);
    report.scale = { crown: fig.crown, sole: fig.sole, pxPerMetreAtGate: +opened.pxPerMetreAtGate.toFixed(2), openingM: 1.45, clearHeightM: 2.15 };
    report.opening = { outfitWidthM: +opened.outfitWidthM.toFixed(3), pass: opened.pass.map(n => +n.toFixed(1)), hemAboveSoleM: +opened.hemAboveSoleM.toFixed(3) };
    await photo('before-stage'); await button('Flat arrangement').click(); await photo('before-flat');
    assert.deepEqual((await state()).doll, initial.doll); await button('Shallow stage').click();

    // Put the capelet on with a real drag of its printed paper.
    const start = await pickPoint('capelet'), centre = await page.evaluate(() => gateStudy.garmentCentre('capelet'));
    await button('Try the capelet on').click(); const target = await page.evaluate(() => gateStudy.garmentCentre('capelet')); await button('Undo').click();
    await drag(start, { x: start.x + target.x - centre.x, y: start.y + target.y - centre.y });
    assert.equal((await state()).worn.capelet, true, 'capelet dresses with a real drag');
    const dressed = await inspect();
    assert.ok(dressed.pass, 'the dressed silhouette fits the opening');

    // Walk her through the opening by her head. The gate guides her between the posts.
    const beforeWalk = await state(), head = await pickPoint('doll');
    await drag(head, { x: head.x + 40, y: head.y - 70 });
    let walked = await state(), beyond = await inspect();
    assert.equal(beyond.side, 1, 'she is beyond the gate');
    assert.ok(Math.abs(walked.doll.x - (beforeWalk.doll.x + 40)) < .5); assert.ok(walked.doll.x >= dressed.pass[0] && walked.doll.x <= dressed.pass[1], 'her path lay within the opening');
    assert.deepEqual(walked.worn, beforeWalk.worn); assert.deepEqual(walked.loose, beforeWalk.loose); assert.deepEqual(walked.items, beforeWalk.items);
    assert.ok(Math.abs(beyond.soleY - beyond.groundAtDoll) < 1e-6, 'her feet stay on the stone beyond the gate');
    await photo('through-stage');
    for (const part of ['doll', 'top', 'skirt', 'capelet']) assert(await pickPoint(part), part + ' is reachable beyond the gate');

    // Behind a post: drawing and picking agree. Step right on the landing.
    await choose('doll'); await button('Walk through the gate').click(); for (let i = 0; i < 14; i++) await button('Move right').click();
    const hidden = await state(), behindPost = await inspect();
    assert.equal(behindPost.side, 1);
    const sampled = await page.evaluate(box => {
      const covered = [], visible = [];
      for (let y = Math.ceil(box.minY); y < box.maxY; y += 3) for (let x = Math.ceil(box.minX); x < box.maxX; x += 3) {
        let solid = true; for (let dy = -2; dy <= 2 && solid; dy++) for (let dx = -2; dx <= 2; dx++) if (!gateStudy.occludes(x + dx, y + dy)) { solid = false; break; }
        if (solid) covered.push([x, y]); else if (!gateStudy.occludes(x, y) && gateStudy.hit(x, y)) visible.push([x, y]);
      }
      return { covered, visible, picks: covered.filter(([x, y]) => gateStudy.hit(x, y) !== undefined).length };
    }, behindPost.dollBox);
    assert.ok(sampled.covered.length > 60, 'the post stands over part of her outfit');
    assert.equal(sampled.picks, 0, 'a press on the covering post never picks what is behind it');
    assert.ok(sampled.visible.length > 300, 'the rest of her still picks');
    const colours = pts => page.locator('#garden').evaluate((c, pts) => { const d = c.getContext('2d').getImageData(0, 0, 1200, 900).data; return pts.map(([x, y]) => [...d.slice((y * 1200 + x) * 4, (y * 1200 + x) * 4 + 4)].join()); }, pts);
    const coveredWithHer = await colours(sampled.covered);
    await photo('behind-post-stage');
    // The selection controls still reach her clothes behind the post.
    await choose('capelet'); await button('Lay beside her').click(); assert.equal((await state()).worn.capelet, false);
    await button('Undo').click(); assert.deepEqual(await state(), hidden);
    await button('Flat arrangement').click(); await photo('behind-post-flat');
    assert.equal(await page.evaluate(() => gateStudy.occludes(...Object.values(gateStudy.head()))), false, 'nothing covers her in the flat view');
    await button('Shallow stage').click();
    // The same post pixels without her: the post was drawn over her, not under.
    await choose('doll'); await button('Back to the path').click();
    assert.deepEqual(await colours(sampled.covered), coveredWithHer, 'covered pixels are the post itself');
    await button('Walk through the gate').click(); for (let i = 0; i < 14; i++) await button('Move right').click();
    assert.deepEqual((await state()).doll, hidden.doll);

    // Change her clothes beyond the gate: lift the capelet off by its paper, then dress again.
    let grip = await pickPoint('capelet'); await drag(grip, { x: 1060, y: 470 });
    assert.equal((await state()).worn.capelet, false, 'capelet lifted off behind the post');
    await button('Undo').click(); assert.equal((await state()).worn.capelet, true);
    await choose('top'); await button('Lay beside her').click(); assert.equal((await state()).worn.top, false);
    await button('Put on').click(); assert.equal((await state()).worn.top, true);
    await choose('doll'); await button('Walk through the gate').click();

    // A modest resize of the skirt, then a real refold of its print.
    await choose('skirt');
    const beforeResize = await state(), beforeImage = await digest();
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('22');
    await button('Apply paper size').click();
    const resized = await state(), fit = await inspect();
    assert.equal(resized.items[1].paperSize.sideCm, 22); assert.deepEqual(resized.doll, beforeResize.doll); assert.deepEqual(resized.worn, beforeResize.worn);
    assert.deepEqual(resized.items[0], beforeResize.items[0]); assert.deepEqual(resized.items[2], beforeResize.items[2]);
    assert.notEqual(await digest(), beforeImage, 'the larger skirt is drawn');
    assert.ok(fit.outfitWidthM > dressed.outfitWidthM, 'the measured silhouette widens with the skirt');
    assert.ok(fit.hemAboveSoleM > 0, 'the longer hem still clears the stone');
    await button('Undo').click(); assert.deepEqual(await state(), beforeResize); assert.equal(await digest(), beforeImage);
    await page.getByLabel('Paper square (cm)', { exact: true }).fill('22'); await button('Apply paper size').click();
    const resizedImage = await digest();
    await refold(); assert.equal(await table.locator('body').evaluate(() => paperCouture.garmentId), 'skirt');
    await table.getByRole('button', { name: 'Position print', exact: true }).click(); await table.getByRole('button', { name: 'Left', exact: true }).click();
    await table.getByRole('button', { name: 'Done', exact: true }).click(); await button('Cancel refold').click();
    assert.deepEqual(await state(), resized, 'Cancel keeps the garden as it was'); assert.equal(await digest(), resizedImage);
    await refold(); await table.getByRole('button', { name: 'Position print', exact: true }).click(); await table.getByRole('button', { name: 'Left', exact: true }).click();
    await table.getByRole('button', { name: 'Done', exact: true }).click(); await button('Fold and return').click();
    await page.locator('.refold-table').waitFor({ state: 'detached' });
    const refolded = await state(), refit = await inspect();
    assert.deepEqual(refolded.doll, resized.doll); assert.deepEqual(refolded.worn, resized.worn); assert.deepEqual(refolded.loose, resized.loose);
    assert.equal(refolded.items[1].paperSize.sideCm, 22); assert.equal(refolded.items[1].y, resized.items[1].y);
    assert.notDeepEqual(refolded.items[1].snapshot, resized.items[1].snapshot, 'the print moved');
    const refoldedImage = await digest(); assert.notEqual(refoldedImage, resizedImage);
    await button('Undo').click(); assert.deepEqual(await state(), resized); assert.equal(await digest(), resizedImage);
    await refold(); await table.getByRole('button', { name: 'Position print', exact: true }).click(); await table.getByRole('button', { name: 'Left', exact: true }).click();
    await table.getByRole('button', { name: 'Done', exact: true }).click(); await button('Fold and return').click();
    await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual(await state(), refolded); assert.equal(await digest(), refoldedImage);
    report.resized = { skirtCm: 22, outfitWidthM: +refit.outfitWidthM.toFixed(3), pass: refit.pass.map(n => +n.toFixed(1)), hemAboveSoleM: +refit.hemAboveSoleM.toFixed(3) };

    // Walk the resized, refolded outfit back through the gate by dragging her head.
    let h = await pickPoint('doll'); await drag(h, { x: h.x + 120, y: h.y + 80 });
    let back = await state(), backFit = await inspect();
    assert.equal(backFit.side, -1, 'she came back to the path');
    assert.ok(backFit.dollBox.maxY - backFit.soleY < 1e-6, 'nothing hangs below her soles');
    h = await pickPoint('doll'); await drag(h, { x: h.x - 200, y: h.y - 70 });
    const again = await inspect(); assert.equal(again.side, 1, 'and through again');
    assert.deepEqual((await state()).items, refolded.items);
    // Mid-gateway, the dressed card stays between the posts with the lab's 3 cm margin.
    await choose('doll'); await button('Back to the path').click();
    for (let i = 0; i < 3; i++) await button('Move farther back or up').click();
    for (let i = 0; i < 12; i++) await button('Move right').click();
    const doorway = await inspect(), inDoor = await state();
    assert.equal(doorway.side, 0, 'standing in the open gateway');
    const left = doorway.placement.x + doorway.registration.openL * doorway.placement.k, right = doorway.placement.x + doorway.registration.openR * doorway.placement.k;
    const margin = .03 * doorway.pxPerMetreAtGate;
    assert.ok(doorway.dollBox.minX >= left + margin - 1e-6 && doorway.dollBox.maxX <= right - margin + 1e-6, 'the resized outfit clears both posts');
    report.gateway = { x: +inDoor.doll.x.toFixed(1), clearLeftM: +((doorway.dollBox.minX - left) / doorway.pxPerMetreAtGate).toFixed(3), clearRightM: +((right - doorway.dollBox.maxX) / doorway.pxPerMetreAtGate).toFixed(3) };
    await photo('gateway-resized'); await button('Walk through the gate').click();

    // Pointer cancellation is not a saved move; Escape restores the drag start.
    const beforeCancel = await state(); const hp = await point(await pickPoint('doll'));
    await page.mouse.move(hp.x, hp.y); await page.mouse.down(); await page.mouse.move(hp.x - 40, hp.y + 30, { steps: 4 });
    await page.locator('#garden').press('Escape'); await page.mouse.up();
    assert.deepEqual(await state(), beforeCancel);

    // Reload is exact; the photograph is the displayed picture.
    await photo('after-stage');
    const saved = await state(), png = await pixels();
    await page.reload(); await page.waitForFunction(() => window.gateStudy);
    assert.deepEqual(await state(), saved); assert.equal(await pixels(), png, 'reload renders identically');
    const pending = page.waitForEvent('download'); await button('Photograph').click(); const dl = await pending;
    const file = path.join(out, 'download.png'); await dl.saveAs(file); const bytes = fs.readFileSync(file);
    assert.equal(dl.suggestedFilename(), 'plum-garden-gate-stage.png');
    assert.equal(bytes.readUInt32BE(16), 1200); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(bytes.toString('base64'), png.split(',')[1], 'download is the displayed photograph');
    await button('Flat arrangement').click(); await photo('after-flat');
    assert.deepEqual((await state()).items, saved.items); await button('Shallow stage').click();
    const storage = await page.evaluate(o => Object.fromEntries(Object.keys(o).map(k => [k, localStorage.getItem(k)])), others);
    assert.deepEqual(storage, others, 'pinboard, pavilion and unrelated saves are untouched');

    // Tablet-size touch emulation: the same pointer path walks her with a finger.
    await page.setViewportSize({ width: 1024, height: 1366 }); await button('Restore opening').click();
    await page.locator('#garden').scrollIntoViewIfNeeded(); const th = await point(await pickPoint('doll'));
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 7, radiusY: 7, force: 1, id: 1 }] });
    await touch('touchStart', th.x, th.y); for (let i = 1; i <= 8; i++) await touch('touchMove', th.x, th.y - i * 9); await touch('touchEnd');
    assert.equal((await inspect()).side, 1, 'a finger drag takes her through the gate');
    await page.screenshot({ path: path.join(out, 'tablet-1024x1366.png'), fullPage: true });
    await page.setViewportSize({ width: 820, height: 1180 }); await page.screenshot({ path: path.join(out, 'tablet-820x1180.png'), fullPage: true });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no tablet horizontal overflow');
    // Narrow phone layout.
    await page.setViewportSize({ width: 390, height: 844 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no phone horizontal overflow');
    for (const b of await page.locator('button:visible').all()) assert((await b.boundingBox()).height >= 44, 'controls at least 44 CSS pixels tall');
    await page.screenshot({ path: path.join(out, 'phone-390x844.png'), fullPage: true });
    await choose('skirt'); await refold();
    assert(await button('Fold and return').isVisible()); assert((await button('Fold and return').boundingBox()).height >= 44);
    await page.screenshot({ path: path.join(out, 'phone-refold.png') });
    await button('Cancel refold').click();
    await page.setViewportSize({ width: 320, height: 640 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow at 320px');

    // A newer save in another tab is never overwritten; a malformed one is left alone.
    await page.evaluate(() => localStorage.setItem(gateStudy.saveKey, 'newer-tab-save'));
    await button('Back to the path').click();
    assert.equal(await page.evaluate(() => localStorage.getItem(gateStudy.saveKey)), 'newer-tab-save');
    await page.evaluate(() => localStorage.setItem(gateStudy.saveKey, JSON.stringify({ version: 999, doll: { x: 0, depth: 0 } })));
    await page.reload(); await page.waitForFunction(() => window.gateStudy);
    assert.deepEqual(await state(), initial, 'an unreadable save opens the opening without a write');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(gateStudy.saveKey)).version), 999);
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    console.log('PASS gate: shared scale and ground line, dressing drag, walking through the opening, post occlusion agrees with picking, controls behind a post, clothes changed beyond the gate, 22 cm resize, print Refold with Cancel and Undo, resized passage clearance, cancellation, exact reload and photograph, isolated saves, tablet touch emulation, 390/320px phone layout.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
function gateKey(key) { return key === 'paper-couture:gate-study:1'; }
