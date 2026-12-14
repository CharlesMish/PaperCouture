const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = process.env.OUT_DIR || '/tmp/room';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: [
      '--no-sandbox',
      '--disable-accelerated-2d-canvas',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1310, height: 900 } });
    const errors = [];
    page.on('pageerror', (error) => {
      errors.push(error.message);
      console.error(error.stack);
    });
    await page.goto(new URL('studies/fitting/', process.env.BASE_URL || 'http://localhost:5173/').href);
    await page.waitForSelector('#save:enabled');
    const notes = async () => page.locator('dd').allTextContents();
    const shot = (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 91, fullPage: true });
    const click = (id) => page.locator(id).click();
    const size = async (n) => {
      await page.fill('#size', String(n));
      await page.press('#size', 'Enter');
    };
    const current = await notes();
    console.log('First fit', current);
    await shot('opening');
    await page.selectOption('#skirt', 'rain');
    console.log('Rain', await notes());
    await size(19);
    console.log('19 cm', await notes());
    assert.match((await notes())[0], /gap/);
    await click('#view button:last-child');
    await shot('waist');
    await size(24);
    await click('#view button:nth-child(2)');
    await click('#highlight');
    console.log('24 cm', await notes());
    assert.equal((await notes())[1], 'Right side');
    await shot('arms');
    await click('#return');
    assert.equal(await page.inputValue('#size'), '21');
    assert.equal((await notes())[1], 'Clear');
    await page.selectOption('#layer', 'coat');
    console.log('Swing', await notes());
    assert.equal((await notes())[2], 'None');
    await click('[data-top="camp"]');
    assert.notEqual((await notes())[1], 'Clear');
    await shot('camp');
    await click('[data-pose="blossom"]');
    await click('[data-top="wrap"]');
    await page.selectOption('#skirt', 'plum');
    await page.selectOption('#layer', 'capelet');
    console.log('Plum', await notes());
    await shot('plum');
    await click('[data-pose="snow"]');
    await click('[data-top="vest"]');
    await click('#up');
    assert.equal(await page.inputValue('#size'), '17.5');
    await click('#undo');
    assert.equal(await page.inputValue('#size'), '17');
    await page.selectOption('#paper', 'atelier-camellia');
    await page.reload();
    await page.waitForSelector('#save:enabled');
    assert.equal(await page.inputValue('#paper'), 'atelier-camellia');
    assert.equal(await page.inputValue('#size'), '17');
    assert.equal(await page.locator('[data-pose="snow"]').getAttribute('aria-pressed'), 'true');
    const download = page.waitForEvent('download');
    await click('#save');
    await (await download).saveAs(path.join(out, 'proof.png'));
    await click('#reset');
    assert.deepEqual(await notes(), current);
    await click('#personal');
    await click('[data-stock="atelier-showers"]');
    await page.waitForTimeout(550);
    assert.equal(await page.getAttribute('[data-pc="scene"]', 'aria-pressed'), 'true');
    await shot('print');
    await click('[data-pc="apply"]');
    await page.waitForSelector('dialog', { state: 'hidden' });
    assert.equal(await page.inputValue('#paper'), 'atelier-showers');
    await shot('pattern');
    await click('#undo');
    assert.equal(await page.inputValue('#paper'), '');
    for (const width of [820, 390, 320]) {
      await page.setViewportSize({ width, height: 825 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      await shot('screen-' + width);
    }
    assert.deepEqual(errors, []);
    console.log('Fitting room passed');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
