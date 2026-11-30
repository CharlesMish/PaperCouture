// Run against a served app with BASE_URL. The bookmark and pinboard have separate saves.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 850 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
    await page.goto(base + '/experiments/bookmark/index.html');
    await page.getByRole('button', { name: 'Hand on right' }).waitFor();
    const table = page.locator('#table');
    // Change only the sleeve paper. The arm changes while the body and feet below it stay the same.
    const crop = async (x, y, w, h) => table.evaluate((c, a) => {
      const pixels = c.getContext('2d').getImageData(...a).data;
      let hash = 0;
      for (const n of pixels) hash = Math.imul(hash, 31) + n | 0;
      return hash;
    }, [x, y, w, h]);
    const sleeve = await crop(260, 365, 45, 65), hem = await crop(360, 580, 90, 150);
    const sleeves = page.getByLabel('Pair of sleeves', { exact: true });
    await sleeves.selectOption('plum-scatter');
    assert.notEqual(await crop(260, 365, 45, 65), sleeve);
    assert.equal(await crop(360, 580, 90, 150), hem);
    // Take the printed face of the fan across the body and put its rivet at the other hand.
    const r = await table.boundingBox();
    const from = { x: r.x + r.width * .762, y: r.y + r.height * .317 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x - r.width * .43, from.y + r.height * .035, { steps: 12 });
    await page.mouse.up();
    const left = page.getByRole('button', { name: 'Hand on left' });
    assert.equal(await left.getAttribute('aria-pressed'), 'true');
    await page.reload(); await left.waitFor();
    assert.equal(await left.getAttribute('aria-pressed'), 'true');
    assert.equal(await sleeves.inputValue(), 'plum-scatter');
    await page.getByRole('button', { name: 'Set beside her' }).click();
    assert.equal(await page.getByRole('status').textContent(), 'Fan on the page.');
    await page.setViewportSize({ width: 320, height: 720 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByRole('button', { name: 'Hand on right' }).focus();
    await page.keyboard.press('Space');
    assert.equal(await page.getByRole('status').textContent(), 'Fan in the hand on your right.');
    assert.deepEqual(errors, []);
    console.log('Bookmark: independent sleeve paper; fan handoff by drag; saved choices; keyboard placement at 320 px.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
