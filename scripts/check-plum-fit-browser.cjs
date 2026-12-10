/* Plum Blossom waist fit study, against a production build. Buttons, the
 * piece selector and the size controls perform every change; `plumFitStudy`
 * and `plumFitWhich` only observe. The waist is read from an ownership map of
 * the same render. Run with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM; pictures
 * go to OUT_DIR. Tablet and phone sizes are Chromium emulation. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/plum-fit-check';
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
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(plumFitStudy.getState())));
    const fit = () => page.evaluate(() => plumFitStudy.inspect().fit);
    const waist = () => page.evaluate(() => plumFitWhich.measure());
    const pixels = () => page.locator('#garden').evaluate(c => c.toDataURL());
    const photo = async name => fs.writeFileSync(path.join(out, name + '.png'), Buffer.from((await pixels()).split(',')[1], 'base64'));
    const capelet = async on => { if ((await state()).worn.capelet !== on) await page.locator('#capelet').click(); };
    const wear = async (part, on) => { await choose(part); if ((await state()).worn[part] !== on) await button(on ? 'Put on' : 'Lay beside her').click(); };

    // Unrelated saves are present before the study opens, and must survive it.
    await page.goto(new URL('index.html', base).href);
    const others = { 'paper-couture.pinboard.v1': 'preserve-this-old-board', 'paper-couture:pavilion-study:1': 'pavilion-save-untouched',
      'paper-couture:gate-study:1': 'gate-save-untouched', 'paper-couture:recital-room-study:1': 'recital-save-untouched', 'paper-couture:rain-doorway-stage:1': 'rain-save-untouched', 'fit-unrelated-setting': 'untouched' };
    await page.evaluate(o => { localStorage.clear(); for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, others);
    await page.goto(new URL('studies/plum-fit/index.html', base).href); await page.waitForFunction(() => window.plumFitStudy);
    const initial = await state();
    assert.equal(await fit(), 0, 'opens on the earlier fit, the evidence baseline');
    assert.deepEqual(initial.worn, { top: true, skirt: true, capelet: false });

    // The labelled map panel names the pieces it shows.
    await page.locator('#which summary').click();
    const legend = await page.locator('#which-legend li').allTextContents();
    for (const name of ['Doll', 'Oat top', 'Oat top, lining', 'Skirt', 'Skirt, paper backing', 'Capelet']) assert(legend.includes(name), `legend names ${name}`);
    assert.match(await page.locator('#which-map').getAttribute('data-owners'), /doll.*skirt:front.*top:front/);

    // Each fit, capelet off and on, read from the ownership map.
    report.fits = {};
    const names = ['earlier', 'centred', 'centred-21'];
    for (let i = 0; i < 3; i++) {
      assert.equal(await fit(), i);
      const off = await waist(); await photo(`${names[i]}-off`);
      await capelet(true); const on = await waist(); await photo(`${names[i]}-on`);
      assert(on.owners.includes('capelet:front'), 'the capelet is on');
      assert.deepEqual(on.band, off.band, 'the capelet does not move the waist');
      assert.ok(Math.abs(on.topBelowCm2 - off.topBelowCm2) < .5, 'and covers nothing at the waist');
      await capelet(false);
      report.fits[names[i]] = { bandCentreU: +off.band.centre.toFixed(3), bandU: [+off.band.left.toFixed(3), +off.band.right.toFixed(3)], topBelowBandCm2: +off.topBelowCm2.toFixed(1) };
      if (i === 0) { assert.ok(off.topBelowCm2 > 30, 'the earlier fit shows the top below its band'); assert.ok(off.band.centre > .1, 'with the band off centre'); }
      else { assert.equal(off.topBelowCm2, 0, `${names[i]}: no top below the band`); assert.ok(Math.abs(off.band.centre) < .01, `${names[i]}: band centred`); }

      // She removes a garment: the skirt alone stays centred on her (or not, today), and the top alone is untouched.
      await wear('top', false); const skirtOnly = await waist();
      assert(!skirtOnly.owners.includes('top:front'), 'top laid aside');
      assert.deepEqual(skirtOnly.band, off.band, 'the skirt keeps its place without the top');
      await capelet(true); assert.deepEqual((await waist()).band, off.band); await capelet(false);
      await wear('top', true); await wear('skirt', false);
      const topOnly = await page.evaluate(() => plumFitWhich.draw());
      if (i === 0) report.topOnly = topOnly; else assert.equal(topOnly, report.topOnly, 'without the skirt every fit looks the same');
      await wear('skirt', true);
      assert.deepEqual((await waist()).band, off.band, 'dressed again, the same waist');
      await page.locator('#fit').click();
    }
    delete report.topOnly;
    assert.equal(await fit(), 0, 'the button cycles back to the earlier fit');

    // Undo steps back through the fits; the outfit and her place are kept.
    await page.locator('#fit').click(); const centred = await state(); await page.locator('#fit').click();
    await button('Undo').click(); assert.deepEqual(await state(), centred);
    assert.deepEqual(centred.worn, initial.worn); assert.deepEqual(centred.doll, initial.doll);
    assert.deepEqual(centred.items.filter((_, i) => i !== 1), initial.items.filter((_, i) => i !== 1), 'only the skirt changes');

    // A size change from the controls is her own fit; Undo restores the centred one.
    await choose('skirt'); await page.locator('#paper-size').fill('23'); await button('Apply paper size').click();
    assert.equal(await fit(), -1); assert.match(await page.locator('#garden').getAttribute('aria-label'), /her own fit/);
    assert.equal((await waist()).topBelowCm2, 0, 'a larger skirt stays clear of the top at the waist');
    await button('Undo').click(); assert.deepEqual(await state(), centred);

    // Refold opens the shared folding table for the fitted skirt; Cancel keeps it.
    await choose('skirt'); await button('Paper, pattern & Refold').click();
    await page.frameLocator('.refold-table iframe').getByLabel('Folding steps').waitFor();
    await button('Cancel refold').click(); await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.deepEqual(await state(), centred, 'a cancelled Refold changes nothing');

    // Walking beneath the roof keeps the fit, and the post can stand in front.
    await button('Walk beneath the roof').click(); await photo('centred-shelter');
    assert.equal(await fit(), 1); assert.equal((await waist()).topBelowCm2, 0);
    await button('Back to the path').click();

    // Reload is exact; the photograph is the displayed picture.
    const saved = await state(), png = await pixels();
    await page.reload(); await page.waitForFunction(() => window.plumFitStudy);
    assert.deepEqual(await state(), saved); assert.equal(await pixels(), png, 'reload renders identically');
    assert.equal(await fit(), 1);
    const pending = page.waitForEvent('download'); await button('Photograph').click(); const dl = await pending;
    const file = path.join(out, 'download.png'); await dl.saveAs(file); const bytes = fs.readFileSync(file);
    assert.equal(dl.suggestedFilename(), 'plum-fit-stage.png');
    assert.equal(bytes.readUInt32BE(16), 1200); assert.equal(bytes.readUInt32BE(20), 900);
    assert.equal(bytes.toString('base64'), png.split(',')[1], 'download is the displayed photograph');
    await button('Flat arrangement').click(); assert.equal((await waist()).topBelowCm2, 0); await photo('centred-flat'); await button('Shallow stage').click();
    const storage = await page.evaluate(o => Object.fromEntries(Object.keys(o).map(k => [k, localStorage.getItem(k)])), others);
    assert.deepEqual(storage, others, 'pinboard, pavilion, gate, recital, rain and unrelated saves are untouched');

    // Tablet and phone layouts (emulation).
    for (const [w, h] of [[1024, 1366], [820, 1180], [390, 844], [320, 640]]) {
      await page.setViewportSize({ width: w, height: h });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no horizontal overflow at ${w}px`);
      if (w <= 390) for (const b of await page.locator('button:visible').all()) assert((await b.boundingBox()).height >= 44, 'controls at least 44 CSS pixels tall');
      await page.screenshot({ path: path.join(out, `layout-${w}x${h}.png`), fullPage: true });
    }

    // A newer save in another tab is never overwritten.
    await page.evaluate(() => localStorage.setItem(plumFitStudy.saveKey, 'newer-tab-save'));
    await page.locator('#fit').click();
    assert.equal(await page.evaluate(() => localStorage.getItem(plumFitStudy.saveKey)), 'newer-tab-save');
    assert.deepEqual(errors, []);
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    console.log('PASS plum fit: ownership legend, three fits with capelet off and on, garment removal, fit cycle and Undo, own-size fit, cancelled Refold, shelter, exact reload and photograph, flat view, isolated saves, tablet and phone layout emulation.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
