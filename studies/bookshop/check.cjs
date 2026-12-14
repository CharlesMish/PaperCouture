// Runs against a served build with the repository's usual browser environment.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = new URL('studies/bookshop/', process.env.BASE_URL || 'http://127.0.0.1:4173/');
const out = process.env.OUT_DIR || '/tmp/bookshop-check';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1360, height: 1000 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(120000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const ready = () => page.waitForFunction(() => !!window.bookshopStudy && document.fonts.status === 'loaded');
    const click = (id) => page.locator('#' + id).click();
    const canvas = page.locator('#garden');
    const pixels = () => canvas.evaluate((c) => c.toDataURL().split(',')[1]);
    // Compare the serialised arrangements used by storage, omitting optional fields whose value is undefined.
    const state = async () =>
      JSON.parse(await page.evaluate(() => JSON.stringify(window.bookshopStudy.getState())));
    async function photo(name) {
      const b = Buffer.from(await pixels(), 'base64');
      fs.writeFileSync(path.join(out, name + '.png'), b);
      return b;
    }
    async function fit() {
      const result = await page.evaluate(() => {
        const s = window.bookshopStudy,
          head = s.head(),
          b = s.inspect();
        return {
          picked: s.hit(head.x, head.y),
          ground: b.ground,
          sole: b.soleY,
          margin: b.overhead,
          grip: b.gripFromHandPx,
        };
      });
      assert.equal(result.picked, 'doll');
      assert.ok(result.margin >= 10, 'umbrella clears the top edge');
      assert.ok(result.grip < 0.1, 'hook held by raised hand');
      assert.ok(Math.abs(result.ground - result.sole) < 1, 'soles meet pavement');
    }
    await page.goto(url.href);
    await ready();
    const first = await state();
    assert.equal(first.items[4].foldRecipe.umbrella, 'open');
    assert.deepEqual(
      [1, 4, 5].map((i) => first.items[i].snapshot.materials[0].paper.id),
      ['atelier-peacock', 'atelier-persimmon', 'atelier-camellia'],
    );
    await fit();
    const picture = await photo('opening');
    assert.equal(
      await page.evaluate(() => window.bookshopStudy.hit(1030, 560)),
      undefined,
      'drawer leaves no hidden hit target',
    );
    assert.ok(await page.isDisabled('#animate'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await click('animate');
    await page.waitForFunction(() =>
      document
        .getElementById('rainfall')
        .getContext('2d')
        .getImageData(0, 0, 1200, 900)
        .data.some((b) => b),
    );
    const download = page.waitForEvent('download');
    await click('photo');
    const dest = path.join(out, 'still.png');
    await (await download).saveAs(dest);
    assert.ok(picture.equals(fs.readFileSync(dest)), 'motion leaves the photograph still');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => document.getElementById('animate').disabled);
    assert.equal(await page.locator('#animate').getAttribute('aria-pressed'), 'false');
    await click('lamplight');
    assert.ok(!picture.equals(await photo('lamplight')));
    await click('door');
    await fit();
    assert.ok((await state()).doll.depth > 0.6);
    await click('umbrella');
    await fit();
    await photo('closed');
    const closed = await state();
    assert.equal(closed.items[4].foldRecipe.umbrella, 'closed');
    assert.equal(closed.items[4].snapshot.materials[0].paper.id, 'atelier-persimmon');
    // Check that the foreground actually covers pixels of the laid-aside blouse.
    await page.selectOption('#selected', 'blouse');
    await click('dress');
    const hidden = await page.evaluate(() => {
      const s = window.bookshopStudy;
      const { x, y } = s.garmentCentre('blouse');
      return { x, y };
    });
    const rect = await canvas.boundingBox();
    const move = (x, y) => page.mouse.move(rect.x + (x * rect.width) / 1200, rect.y + (y * rect.height) / 900);
    await move(hidden.x, hidden.y);
    await page.mouse.down();
    await move(1025, 625);
    await page.mouse.up();
    assert.equal(await page.evaluate(() => window.bookshopStudy.occludes(1025, 625)), true);
    assert.equal(await page.evaluate(() => window.bookshopStudy.hit(1025, 625)), undefined);
    await click('flat');
    assert.equal((await state()).mode, 'flat');
    await fit();
    assert.equal(await page.evaluate(() => window.bookshopStudy.hit(1025, 625)), 'blouse');
    await click('stage');
    await click('dress');
    assert.equal((await state()).worn.blouse, true);
    await click('outfit');
    const pleats = await state();
    assert.equal(pleats.items[5].foldRecipe.design, 'pleats');
    assert.deepEqual(pleats.items[0], first.items[5]);
    await click('outfit');
    assert.deepEqual((await state()).items[5], first.items[5]);
    await click('undo');
    assert.ok(require('node:util').isDeepStrictEqual(await state(), pleats), 'preserved pleated outfit');
    await page.reload();
    await ready();
    assert.ok(require('node:util').isDeepStrictEqual(await state(), pleats), 'preserved pleated outfit');
    assert.equal(await page.locator('#lamplight').getAttribute('aria-pressed'), 'true');
    await click('reset');
    assert.ok(require('node:util').isDeepStrictEqual(await state(), first), 'restored opening');
    for (const width of [820, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS bookshop fit, light, motion, still photo, picking, skirt swaps, Undo, reload and narrow layouts.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
