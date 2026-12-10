/* The centred Plum skirt (waist fit study, fit A) in every fresh Plum opening:
 * the original scene's pinboard, the garden pavilion and the garden gate.
 * Against a production build. Buttons and real pointer drags perform every
 * change; the page hooks only observe. The waist is read by picking: which
 * paper is topmost at each point just below the skirt's upper edge.
 *
 * Also checks that saved arrangements and player adjustments are kept: a board
 * or study saved with the skirt in its earlier place, or moved by the player,
 * reopens exactly as saved, and a resize does not recentre the skirt.
 * Run with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM; pictures go to OUT_DIR. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/plum-centred-check';
fs.mkdirSync(out, { recursive: true });
const EARLIER = -2.7755575615628914e-17, CENTRED = -0.12300000000000003, CM = 1.75 / 3.375 * 100, UNIT = 148;
const report = {};
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true, args: ['--no-sandbox'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await context.newPage(); page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const button = name => page.getByRole('button', { name, exact: true });
    const others = { 'paper-couture:recital-room-study:1': 'recital-save-untouched', 'paper-couture:rain-doorway-stage:1': 'rain-save-untouched', 'plum-unrelated-setting': 'untouched' };
    const keep = () => page.evaluate(o => Object.fromEntries(Object.keys(o).map(k => [k, localStorage.getItem(k)])), others);
    await page.goto(new URL('index.html', base).href);
    await page.evaluate(o => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);

    // ---- Stage studies: pavilion and gate ----
    for (const [name, hook, file] of [['pavilion', 'pavilionStudy', 'studies/pavilion/index.html'], ['gate', 'gateStudy', 'studies/gate/index.html']]) {
      const url = new URL(file, base).href, r = report[name] = {};
      const state = () => page.evaluate(h => JSON.parse(JSON.stringify(window[h].getState())), hook);
      const choose = part => page.getByLabel('Choose a piece', { exact: true }).selectOption(part);
      const shot = async n => fs.writeFileSync(path.join(out, `${name}-${n}.png`), Buffer.from((await page.locator('#garden').evaluate(c => c.toDataURL())).split(',')[1], 'base64'));
      // The waist by picking: the skirt's upper edge, its band centre against her
      // centre line, and the Oat top showing below that edge, in cm at her scale.
      const waist = () => page.evaluate(([h, UNIT, CM]) => {
        const H = window[h], t = H.projection(), head = H.head(), s = t.scale, half = Math.round(.75 * UNIT * s);
        const at = (x, y) => H.hit(x, y), x0 = Math.round(t.x) - half, x1 = Math.round(t.x) + half;
        let band = -1;
        for (let y = Math.round(head.y); y < t.y && band < 0; y++) for (let x = x0; x <= x1; x += 2) if (at(x, y) === 'skirt') { band = y; break; }
        if (band < 0) return { band: null };
        const row = []; for (let x = x0; x <= x1; x++) if (at(x, band + 2) === 'skirt') row.push(x);
        let below = 0; for (let y = band + 2; y < band + .45 * UNIT * s; y++) for (let x = x0; x <= x1; x++) if (at(x, y) === 'top') below++;
        const cm = CM / (UNIT * s);
        return { band: { centreCm: +(((row[0] + row[row.length - 1]) / 2 - t.x) * cm).toFixed(2), widthCm: +((row[row.length - 1] - row[0]) * cm).toFixed(1) }, topBelowCm2: +(below * cm * cm).toFixed(1) };
      }, [hook, UNIT, CM]);

      // A fresh opening: the centred skirt, with the capelet off and on.
      await page.goto(url); await page.waitForFunction(h => window[h], hook);
      const opening = await state();
      assert.equal(opening.items[1].x, CENTRED, `${name}: a fresh opening places the skirt centred`);
      assert.deepEqual(opening.worn, { top: true, skirt: true, capelet: false });
      const off = r.capeletOff = await waist(); await shot('opening');
      assert.equal(off.topBelowCm2, 0, `${name}: no Oat top shows below the waistband`);
      assert.ok(Math.abs(off.band.centreCm) < .6, `${name}: the band is centred on her (${off.band.centreCm} cm)`);
      await page.locator('#capelet').click(); assert.equal((await state()).worn.capelet, true);
      const on = r.capeletOn = await waist(); await shot('capelet-on');
      assert.deepEqual(on, off, `${name}: the capelet leaves the waist as it is`);
      await page.locator('#capelet').click();

      // She takes the skirt off and puts it back; the waist is exactly as before.
      await choose('skirt'); await button('Lay beside her').click();
      assert.equal((await state()).worn.skirt, false); assert.equal((await waist()).band, null, `${name}: skirt off`);
      await shot('skirt-off');
      await button('Put on').click();
      const back = await state(); assert.equal(back.worn.skirt, true);
      assert.deepEqual(back.items, opening.items, `${name}: the same skirt in the same place`);
      assert.deepEqual(r.skirtReplaced = await waist(), off, `${name}: replaced, the waist is unchanged`);
      // And again with the capelet on.
      await page.locator('#capelet').click(); await choose('skirt'); await button('Lay beside her').click(); await button('Put on').click();
      assert.deepEqual(await waist(), off, `${name}: replaced under the capelet, the waist is unchanged`); await shot('skirt-replaced-capelet-on');

      // A player's resize is not recentred: the skirt keeps its x, the upper edge holds.
      await button('Restore opening').click(); await choose('skirt');
      await page.locator('#paper-size').fill('23'); await button('Apply paper size').click();
      const resized = await state(); assert.equal(resized.items[1].paperSize.sideCm, 23);
      assert.equal(resized.items[1].x, CENTRED, `${name}: a resize keeps the skirt's own x`);
      r.resized23 = await waist();
      await button('Undo').click(); assert.deepEqual((await state()).items, opening.items);

      // A save from before (skirt in its earlier place) and a player-moved skirt reopen as saved.
      for (const [label, x] of [['earlier', EARLIER], ['player', CENTRED + .2]]) {
        const saved = { ...opening, items: opening.items.map((item, i) => i === 1 ? { ...item, x } : item) };
        await page.evaluate(([h, v]) => localStorage.setItem(window[h].saveKey, JSON.stringify(v)), [hook, saved]);
        await page.reload(); await page.waitForFunction(h => window[h], hook);
        assert.deepEqual(await state(), saved, `${name}: the ${label} skirt reopens where it was saved`);
        if (label === 'earlier') { const w = r.earlierSave = await waist(); assert.ok(w.topBelowCm2 > 30, `${name}: the earlier save still shows its own waist`); await shot('earlier-save'); }
        await page.evaluate(h => localStorage.removeItem(window[h].saveKey), hook);
      }
    }

    // The pavilion's fresh opening is the centred skirt (fit A) with the deeper shoulders: the shoulder
    // study's deeper fold, pixel for pixel. The waist fit study keeps its classic-shouldered evidence, so
    // its centred fit is the same waist with the classic top: no Oat below the band either way.
    const picture = async (file, hook) => { await page.goto(new URL(file, base).href); await page.waitForFunction(h => window[h], hook); return page.locator('#garden').evaluate(c => c.toDataURL()); };
    const pavilion = await picture('studies/pavilion/index.html', 'pavilionStudy');
    await page.goto(new URL('studies/plum-shoulder/index.html', base).href); await page.waitForFunction(() => window.plumShoulderStudy);
    await page.locator('#shoulder').click(); assert.equal(await page.evaluate(() => plumShoulderStudy.inspect().shoulder), 1);
    assert.equal(await page.locator('#garden').evaluate(c => c.toDataURL()), pavilion, 'the pavilion opens exactly as the shoulder study\'s deeper fold, on the centred skirt');
    await page.evaluate(() => localStorage.removeItem(plumShoulderStudy.saveKey));
    await page.goto(new URL('studies/plum-fit/index.html', base).href); await page.waitForFunction(() => window.plumFitStudy);
    await page.locator('#fit').click(); assert.equal(await page.evaluate(() => plumFitStudy.inspect().fit), 1);
    assert.notEqual(await page.locator('#garden').evaluate(c => c.toDataURL()), pavilion, 'the waist study keeps its classic-shouldered evidence');
    assert.equal((await page.evaluate(() => plumFitWhich.measure())).topBelowCm2, 0, 'and its centred fit closes the waist too');
    await page.evaluate(() => localStorage.removeItem(plumFitStudy.saveKey));

    // ---- The original scene's pinboard ----
    const r = report.scene = {};
    const settle = () => page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
    const board = () => page.evaluate(() => structuredClone(paperCouture.pinboard.state));
    // The waist on the board: where the top's paper shows below the skirt's upper
    // edge (top paper there and no skirt paper over it), in cm at her scale.
    const waist = () => page.evaluate(CM => {
      const b = paperCouture.pinboard, find = n => b.groups.get(b.state.items.find(i => i.title.startsWith(n)).id), sk = find('Wrap'), tp = find('Cross');
      const pose = b.decor.guideInfo('one').pose, step = .005; let band = -Infinity, span = [];
      for (let y = 1; y > -1 && band === -Infinity; y -= step) for (let x = pose.x - .8; x <= pose.x + .8; x += step) if (b.decor.paperOver(x, y, sk)) { band = y; break; }
      for (let x = pose.x - .8; x <= pose.x + .8; x += step / 5) if (b.decor.paperOver(x, band - .01, sk)) span.push(x);
      let below = 0; for (let y = band - .01; y > band - .4; y -= step) for (let x = pose.x - .8; x <= pose.x + .8; x += step) if (b.decor.paperOver(x, y, tp) && !b.decor.paperOver(x, y, sk)) below++;
      return { bandCentreCm: +(((span[0] + span[span.length - 1]) / 2 - pose.x) * CM).toFixed(2), topBelowCm2: +(below * step * step * CM * CM).toFixed(1) };
    }, CM);
    const wears = () => page.evaluate(() => paperCouture.pinboard.dollCarry('one').items.map(c => paperCouture.pinboard.state.items.find(i => i.id === c.id).title.split(' · ')[0]).sort());
    const px = async (x, y) => { const c = await page.locator('.pinboard-canvas').boundingBox(), l = await page.evaluate(() => ({ w: paperCouture.pinboard.layout.width, h: paperCouture.pinboard.layout.height })); return { x: c.x + (x / l.w + .5) * c.width, y: c.y + (.5 - y / l.h) * c.height }; };
    const drag = async (from, to) => { const a = await px(from.x, from.y), z = await px(to.x, to.y); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + z.x) / 2, (a.y + z.y) / 2, { steps: 3 }); await page.mouse.move(z.x, z.y, { steps: 4 }); await page.mouse.up(); await page.waitForFunction(() => !paperCouture.pinboard.drag); };
    const open = async () => { await page.goto(new URL('?studio=1', base).href); await settle(); };
    await open(); await page.getByRole('button', { name: /^View board \(0\// }).click();
    await button('Open The First Plum Blossom').click(); await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
    const opened = await board();
    assert.equal(opened.items[1].x, CENTRED, 'the fresh scene places the skirt centred');
    const off = r.capeletOff = await waist();
    assert.ok(off.topBelowCm2 < 1, `no Oat top shows below the band (${off.topBelowCm2} cm²)`); assert.ok(Math.abs(off.bandCentreCm) < .6, `band centred (${off.bandCentreCm} cm)`);
    await page.locator('.pinboard-canvas').screenshot({ path: path.join(out, 'scene-opening.png') });
    await button('Try the capelet on').click(); assert.deepEqual(await wears(), ['Cross-wrap top', 'Open-front capelet', 'Wrap skirt']);
    assert.deepEqual(r.capeletOn = await waist(), off, 'the capelet leaves the waist as it is');
    await page.locator('.pinboard-canvas').screenshot({ path: path.join(out, 'scene-capelet-on.png') });
    // Take the skirt off by dragging it aside, then drag it back by the same move.
    const grip = { x: -.05, y: -1.0 }, aside = { x: grip.x - 1.3, y: grip.y + .1 };
    await drag(grip, aside); assert.deepEqual(await wears(), ['Cross-wrap top', 'Open-front capelet'], 'skirt off');
    await page.locator('.pinboard-canvas').screenshot({ path: path.join(out, 'scene-skirt-off.png') });
    await drag(aside, grip); assert.deepEqual(await wears(), ['Cross-wrap top', 'Open-front capelet', 'Wrap skirt'], 'skirt on again');
    const replaced = (await board()).items[1]; r.replacedDx = +(replaced.x - CENTRED).toFixed(4);
    assert.ok(Math.abs(replaced.x - CENTRED) < .01 && Math.abs(replaced.y - opened.items[1].y) < .01, 'dropped back where it was, within a pointer step');
    const again = r.skirtReplaced = await waist(); assert.ok(again.topBelowCm2 < 1 && Math.abs(again.bandCentreCm) < 1, 'replaced, the waist is still closed');
    await page.locator('.pinboard-canvas').screenshot({ path: path.join(out, 'scene-skirt-replaced.png') });

    // A board saved before the correction, or with the player's own skirt place, reopens as saved.
    for (const [label, x] of [['earlier', EARLIER], ['player', .05]]) {
      const saved = { ...opened, items: opened.items.map((item, i) => i === 1 ? { ...item, x } : item) };
      await page.keyboard.press('Escape');
      await page.evaluate(v => localStorage.setItem('paper-couture.pinboard.v1', JSON.stringify(v)), saved);
      await open(); await page.getByRole('button', { name: /^View board/ }).click(); await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
      assert.equal((await board()).items[1].x, x, `the ${label} board keeps its skirt`);
      assert.deepEqual((await board()).items, saved.items);
      if (label === 'earlier') { const w = r.earlierBoard = await waist(); assert.ok(w.topBelowCm2 > 30, 'and its own waist'); await page.locator('.pinboard-canvas').screenshot({ path: path.join(out, 'scene-earlier-board.png') }); }
    }
    assert.deepEqual(await keep(), others, 'unrelated saves are untouched');
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    console.log('PASS centred Plum skirt: fresh pinboard scene, pavilion and gate open with the waistband centred and no top below it, capelet on and off, skirt removed and replaced; the pavilion matches the shoulder study\'s deeper fold pixel for pixel; resizes keep the skirt\'s x; earlier and player-placed saves reopen as saved.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
