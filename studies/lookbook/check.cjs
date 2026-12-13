// Run against a served production build in a fresh browser context. No test
// hooks write arrangements, photographs or IndexedDB records.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/pc-lookbook-check';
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
    const page = await browser.newPage({ viewport: { width: 1270, height: 960 }, acceptDownloads: true });
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const go = (slug) => page.goto(new URL('studies/' + slug + '/index.html', base).href);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const click = (name) => button(name).click();
    // Compare at the scene's JSON save boundary (-0 serializes as 0).
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.rainDiorama.getState())));
    const photo = () => page.locator('#garden').evaluate((canvas) => canvas.toDataURL().split(',')[1]);
    const save = async (name) => {
      await click('Lookbook');
      await page.getByLabel('Name this look').fill(name);
      await click('Save look');
      await page.getByText('Saved to your lookbook.', { exact: true }).waitFor();
    };
    const download = async (label, file) => {
      const target = path.join(out, file);
      const pending = page.waitForEvent('download');
      await click(label);
      await (await pending).saveAs(target);
      return fs.readFileSync(target);
    };
    const snap = async (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 86 });
    const fits = () =>
      page.evaluate(() => {
        const album = document.querySelector('.pc-lookbook');
        return document.documentElement.scrollWidth <= innerWidth && album.scrollWidth <= album.clientWidth + 1;
      });
    await go('lookbook');
    await page.locator('.lb-welcome').waitFor();
    await page.waitForFunction(() => [...document.images].every((image) => image.naturalWidth));
    await snap('start');
    await go('rain-diorama');
    await page.waitForFunction(() => window.rainDiorama);
    await click('Open umbrella');
    const before = await state(),
      original = await photo();
    await save('Sudden shower');
    assert.equal((await download('Download PNG', 'rain.png')).toString('base64'), original);
    assert.deepEqual(await state(), before);
    await snap('saved');
    await click('Close');
    await click('Approach the doorway');
    await click('Try the pleated skirt');
    const after = await state();
    assert.notDeepEqual(before.doll, after.doll);
    await save('Under the awning');
    await click('Compare with Sudden shower');
    const spread = await download('Download spread', 'spread.png');
    assert.deepEqual([spread.readUInt32BE(16), spread.readUInt32BE(20)], [2592, 1250]);
    await snap('spread');
    await click('Back to one look');
    await page.keyboard.press('Escape');
    assert.deepEqual(await state(), after);
    await page.reload();
    await click('Lookbook');
    await click('Sudden shower');
    await click('Restore look');
    assert.deepEqual(await state(), before);
    assert.equal(await photo(), original);
    await click('Undo');
    assert.deepEqual(await state(), after);

    // Cross-scene navigation lands on a review page without applying the look.
    await go('pavilion');
    await save('Garden walk');
    await click('Sudden shower');
    await page.getByRole('link', { name: 'Review in scene →' }).click();
    await button('Restore look').waitFor();
    assert.deepEqual(await state(), after);
    assert.equal(new URL(page.url()).searchParams.has('look'), false);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 920 });
      assert(await fits(), 'Scene dialog at ' + width);
      await snap('review-' + width);
    }
    await click('Restore look');
    assert.deepEqual(await state(), before);
    await page.reload();
    await page.waitForFunction(() => window.rainDiorama);
    assert.deepEqual(await state(), before);
    assert.equal(await page.locator('dialog.pc-lookbook').count(), 0);
    await go('lookbook');
    await page.getByText('3 saved looks').waitFor();
    assert(await fits());
    await click('Remove from lookbook');
    await click('Keep');
    assert.equal(await page.locator('.lb-select').count(), 3);
    await click('Remove from lookbook');
    await click('Remove look');
    await page.getByText('2 saved looks').waitFor();
    await page.reload();
    await page.getByText('2 saved looks').waitFor();
    // If storage is unavailable, avoid presenting the collection as empty.
    await page.addInitScript(() =>
      Object.defineProperty(window, 'indexedDB', {
        get() {
          throw new DOMException('Storage is disabled', 'SecurityError');
        },
      }),
    );
    await page.reload();
    await page.getByText('This browser could not open the lookbook.', { exact: false }).waitFor();
    assert.equal(await page.locator('.lb-welcome').count(), 0);
    assert.deepEqual(errors, []);
    console.log(
      'PASS lookbook save, exact photograph, spread, restore, Undo, cross-scene review, reload, removal, 320/390/768 layouts.',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
