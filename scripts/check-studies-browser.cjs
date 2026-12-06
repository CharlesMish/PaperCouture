const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = (process.env.BASE_URL || 'http://127.0.0.1:4173').replace(/\/$/, '');
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(base + '/studies/index.html');
    for (const width of [1100, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(() => [...document.images].every(img => img.complete && img.naturalWidth));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Studies fit at ${width}px`);
      if (process.env.CAPTURE_DIR) {
        fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
        await page.screenshot({ path: path.join(process.env.CAPTURE_DIR, `studies-${width}.png`), fullPage: true });
      }
    }
    // The four chosen for iPad play come first, each one link.
    const chosen = page.getByRole('region', { name: 'Chosen for iPad play' }).getByRole('link');
    assert.deepEqual(await chosen.evaluateAll(links => links.map(link => new URL(link.href).search)), ['?scene=first-tracks-in-front', '?scene=rain-shelter-planter', '?scene=market-corner-lemons', '?scene=plum-garden']);
    assert.equal(await page.getByRole('link', { name: 'Try A Little Rain' }).getAttribute('href'), base + '/index.html?scene=a-little-rain');
    assert.equal(await page.getByRole('link', { name: 'Try scenery behind' }).getAttribute('href'), base + '/index.html?scene=first-tracks-behind');
    assert.equal(await page.getByRole('link', { name: 'Try snow in front' }).getAttribute('href'), base + '/index.html?scene=first-tracks-in-front');
    assert.equal(await page.getByRole('link', { name: 'Try the doorway' }).getAttribute('href'), base + '/index.html?scene=rain-shelter');
    assert.equal(await page.getByRole('link', { name: 'Try it with a planter' }).getAttribute('href'), base + '/index.html?scene=rain-shelter-planter');
    assert.equal(await page.getByRole('link', { name: 'Try the paved corner' }).getAttribute('href'), base + '/index.html?scene=market-corner');
    assert.equal(await page.getByRole('link', { name: 'Try it with lemons' }).getAttribute('href'), base + '/index.html?scene=market-corner-lemons');
    assert.equal(await page.getByRole('link', { name: 'Try the garden patch' }).getAttribute('href'), base + '/index.html?scene=plum-garden');
    assert.equal(await page.getByRole('link', { name: 'Try it with a grass edge' }).getAttribute('href'), base + '/index.html?scene=plum-garden-edge');
    await page.getByRole('link', { name: 'Try Bookmark doll' }).click();
    await page.getByRole('button', { name: 'Hand on right' }).waitFor();
    await page.getByRole('link', { name: '← Paper studies' }).click();
    await page.getByRole('heading', { name: 'At the edges of the workshop' }).waitFor();
    await page.getByRole('link', { name: 'Paper Couture', exact: true }).click();
    await page.locator('.scene-entrance').waitFor();
    assert.equal(await page.locator('.scene-card').count(), 5);
    assert.deepEqual(errors, []);
    console.log('Studies: the four chosen for iPad play first; responsive images and links (rain, both First Tracks trials, and the doorway, market corner and garden pairs), Bookmark return, and five-scene home pass.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
