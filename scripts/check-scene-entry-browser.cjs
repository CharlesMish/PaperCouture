const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:5327/';
const capture = process.env.CAPTURE_DIR;
const boardKey = 'paper-couture.pinboard.v1';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const button = name => page.getByRole('button', { name, exact: true });
    const entrance = page.locator('.scene-entrance');
    const saved = () => page.evaluate(key => localStorage.getItem(key), boardKey);
    await page.goto(base);
    await entrance.waitFor({ state: 'visible' });
    assert.equal(await saved(), null, 'viewing scenes does not create a board');
    assert.equal(await button('Continue my board').isVisible(), false);
    assert.equal(await page.locator('.scene-card').count(), 5, 'the five settled scenes are offered');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => paperCouture.controller.step), 0, 'chooser keys do not fold the hidden piece');
    await page.waitForFunction(() => [...document.querySelectorAll('.scene-card img')].every(img => img.complete && img.naturalWidth > 0));
    for (const [width, height] of [[1280, 1450], [820, 1180], [390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height });
      await entrance.evaluate(dialog => { dialog.scrollTop = 0; });
      assert(await entrance.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1), `chooser fits ${width}`);
      assert(await button('Fold a piece').isVisible());
      if (capture) {
        fs.mkdirSync(capture, { recursive: true });
        await page.screenshot({ path: path.join(capture, `scene-entry-${width}.png`) });
      }
      const last = page.locator('.scene-card').last();
      await last.scrollIntoViewIfNeeded();
      assert(await last.isVisible());
    }
    await page.setViewportSize({ width: 1280, height: 1000 });
    await button('Open Before the Recital').click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 2);
    await button('Try the coat on').click();
    const dressed = await saved();
    assert(dressed);
    await button('Return to folding').click();
    await button('Scenes').click();
    assert(await button('Continue my board').isVisible());
    await button('Open The First Plum Blossom').click();
    await button('Keep my board').click();
    assert.equal(await saved(), dressed, 'keeping the board preserves its exact stored arrangement');
    await button('Return to piece').click();
    await button('Scenes').click();
    await button('Open The First Plum Blossom').click();
    await button('Replace current board').click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
    await button('Undo').click();
    assert.equal(await saved(), dressed, 'replacement remains a single undo');
    await page.goto(base);
    await entrance.waitFor({ state: 'visible' });
    assert.equal(await saved(), dressed, 'revisiting the entrance leaves the board saved');
    await button('Continue my board').click();
    assert.equal(await saved(), dressed);
    await button('Return to piece').click();
    await page.waitForURL(url => url.searchParams.get('design') === 'dress');
    assert.equal(new URL(page.url()).searchParams.get('design'), 'dress', 'returning from a scene restores a shareable studio URL');
    await page.getByRole('button', { name: /^View board/ }).click();
    await button('Refold this coat-dress').click();
    const frame = page.frameLocator('.refold-table iframe');
    await frame.locator('#stage').waitFor();
    await page.waitForFunction(() => ![...document.querySelectorAll('.refold-table button')].find(b => b.textContent === 'Fold and return').disabled);
    assert.equal(await frame.locator('.scene-entrance[open]').count(), 0, 'refold opens straight onto its folding table');
    await button('Cancel refold').click();
    await button('Return to folding').click();
    await button('Scenes').click();
    await button('Fold a piece').click();
    assert.equal(await entrance.isVisible(), false);
    assert.equal(new URL(page.url()).searchParams.get('design'), 'dress');
    const direct = new URL(base);
    direct.search = '?design=gown&paper=kintsugi-celadon&step=99&view=display';
    await page.goto(direct.href);
    await page.waitForFunction(() => paperCouture.garmentId === 'gown' && paperCouture.controller.finished);
    assert.equal(await entrance.isVisible(), false, 'a shared garment link stays direct');
    direct.search = '?studio=1';
    await page.goto(direct.href);
    await page.getByRole('button', { name: 'Fold', exact: true }).waitFor();
    assert.equal(await entrance.isVisible(), false, 'direct studio entry stays available');
    await button('Scenes').click();
    assert.equal(await button('Open A Little Rain').count(), 0, 'unfinished rain study is outside the scene chooser');
    await page.getByRole('link', { name: 'Paper studies', exact: true }).click();
    await page.getByRole('link', { name: 'Try A Little Rain', exact: true }).click();
    await button('Replace current board').click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.some(item => item.foldRecipe?.design === 'umbrella'));
    await button('Open umbrella').click();
    assert(await button('Close umbrella').isVisible(), 'the separate rain study opens and its umbrella can unfold');
    assert.deepEqual(errors, []);
    console.log('Scene entrance: fresh and saved boards, safe replacement and Undo, direct folding links, refold iframe, and 320/390/820/1280 px layouts pass.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
