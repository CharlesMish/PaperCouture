const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.MOMENTS_OUT || '/tmp/moments';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: [
      '--no-sandbox',
      '--disable-accelerated-2d-canvas',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1380, height: 1000 }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(90000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(base);
    await p.locator('.diorama-card').first().waitFor();
    const links = await p.locator('.diorama-card').evaluateAll((a) => a.map((l) => l.href));
    assert.equal(new Set(links).size, 6);
    for (const width of [1380, 820, 390, 320]) {
      await p.setViewportSize({ width, height: 1000 });
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.querySelectorAll('.diorama-card img')].map((i) => i.decode()));
      });
      assert(await p.locator('.scene-entrance').evaluate((x) => x.scrollWidth <= x.clientWidth));
      await p.screenshot({ path: out + '/home' + width + '.jpg' });
    }
    await p.setViewportSize({ width: 1360, height: 1020 });
    const old = ['paper-couture:pavilion-study:1', 'paper-couture:rain-diorama:1', 'paper-couture.pinboard.v1'];
    await p.evaluate((keys) => keys.forEach((k) => localStorage.setItem(k, 'test-sentinel')), old);
    for (const i of [1, 2, 3, 4, 5, 6]) {
      const hook = [
        '',
        'bookshopStudy',
        'pavilionStudy',
        'recitalStudy',
        'rainDiorama',
        'tracksStage',
        'bookshopStudy',
      ][i];
      const ready = async () => {
        await p.waitForFunction((h) => window[h], hook);
        await p.evaluate(() => document.fonts.ready);
      };
      const stage = (action) => p.evaluate(([h, m]) => window[h][m](), [hook, action]);
      const state = () => stage('getState');
      const photo = () => p.locator('#garden').evaluate((c) => c.toDataURL());
      if (i === 1) await p.locator('.diorama-card').first().click();
      else await p.goto(links[i - 1]);
      await ready();
      const initial = await state(),
        png = await photo();
      fs.writeFileSync(out + '/' + i + '.png', Buffer.from(png.split(',')[1], 'base64'));
      console.log(i, initial.doll, initial.loose.under || initial.loose.capelet);
      if (i === 4 || i === 6 || i === 1) {
        assert((await stage('inspect')).gripFromHandPx < 0.05);
        assert.equal(initial.worn.over, true);
        if (i === 6) {
          assert.equal(await p.locator('#lamplight').getAttribute('aria-pressed'), 'true');
          assert(initial.items[5].title.includes('Little arrangement'));
          assert(initial.doll.depth > 0.9);
        }
        if (i === 4) {
          assert.equal(initial.items[5].foldRecipe.design, 'pleats');
          await p.click('#outfit');
          assert.equal((await state()).items[5].foldRecipe.design, 'skirt');
          await p.click('#undo');
        }
        for (const button of ['#umbrella', '#door', '#umbrella']) {
          await p.click(button);
          assert((await stage('inspect')).gripFromHandPx < 0.05);
        }
        if (i === 6) await p.click('#drizzle');
        await p.click('#reset');
        assert.deepEqual(await state(), initial);
        if (i === 6) {
          assert.equal(await p.locator('#lamplight').getAttribute('aria-pressed'), 'true');
          await p.click('#undo');
          assert.equal(await p.locator('#drizzle').getAttribute('aria-pressed'), 'true');
          await p.click('#reset');
        }
      }
      if (i === 3) {
        await p.locator('.scene-light button').first().click();
        assert.notEqual(await photo(), png);
        await p.locator('.scene-light button').nth(1).click();
        assert.equal(await photo(), png);
      }
      if (i === 2 || i === 4) {
        const part = i === 2 ? 'capelet' : 'under',
          start = initial.loose[part];
        const jaw = i === 2 ? [933, 360] : [979, 457];
        assert.equal(await p.evaluate(([h, ...q]) => window[h].hit(...q), [hook, ...jaw]), undefined);
        const drag = async (dx, dy) => {
          const at = (await state()).loose[part],
            box = await p.locator('#garden').boundingBox();
          const point = await p.evaluate(
            ([h, x, y, name]) => {
              for (let k = 0; k <= 85; k += 5)
                for (const j of [k, -k]) if (window[h].hit(x + j, y) === name) return x + j;
            },
            [hook, at.x, at.y, part],
          );
          assert(point, 'visible garment');
          const move = (x, y) => p.mouse.move(box.x + (x * box.width) / 1200, box.y + (y * box.height) / 900);
          await move(point, at.y);
          await p.mouse.down();
          await move(point + dx, at.y + dy);
          await p.mouse.up();
        };
        await drag(-145, 85);
        assert(Math.abs((await state()).loose[part].x - start.x) > 100);
        await drag(138, -75);
        assert.deepEqual((await state()).loose[part], start);
        await p.selectOption('#selected', part);
        await p.click('#dress');
        if (i === 4) {
          const swapped = await state();
          assert(!swapped.worn.under && swapped.worn.over && swapped.items[5].foldRecipe.design === 'skirt');
          await p.click('#undo');
          await p.selectOption('#selected', part);
        } else {
          assert((await state()).worn[part]);
          await p.click('#dress');
        }
        assert.deepEqual((await state()).loose[part], start);
        await drag(-135, 45);
        await p.click('#hang');
        assert.deepEqual((await state()).loose[part], start);
        await p.fill('#paper-size', '14');
        await p.locator('#resize button[type=submit]').click();
        const small = await state();
        assert.notEqual(small.loose[part].y, start.y);
        await p.click('#undo');
        assert.deepEqual((await state()).loose[part], start);
        await p.reload();
        await ready();
        assert.deepEqual((await state()).loose[part], start);
        assert.equal(await photo(), png);
      }
      await p.setViewportSize({ width: 390, height: 844 });
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.setViewportSize({ width: 1360, height: 1020 });
    }
    assert(await p.evaluate((keys) => keys.every((k) => localStorage.getItem(k) === 'test-sentinel'), old));
    assert.deepEqual(errors, []);
    console.log('Six moments passed');
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
