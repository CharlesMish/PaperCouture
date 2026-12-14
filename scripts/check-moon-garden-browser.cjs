const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'),
  assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.MOON_OUT || '/tmp/moon-garden';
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
    const p = await browser.newPage({ viewport: { width: 1400, height: 1040 }, reducedMotion: 'reduce' });
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log('page', e.message);
    });
    const ready = async () => {
      await p.waitForFunction(() => window.moonGarden);
      await p.evaluate(() => document.fonts.ready);
    };
    const state = () => p.evaluate(() => moonGarden.getState());
    const hung = () => p.evaluate(() => moonGarden.inspect().hanging);
    const ids = async () =>
      (await state()).items.map((i) => i.snapshot.materials.find((m) => m.paper?.side === 'front').paper.id);
    const pixels = () => p.locator('#garden').evaluate((c) => c.toDataURL());
    const shot = async (name) =>
      fs.writeFileSync(out + '/' + name + '.png', Buffer.from((await pixels()).split(',')[1], 'base64'));
    const click = (sel) => p.click(sel);
    const button = (name) => p.getByRole('button', { name, exact: true });
    const choose = (part) => p.selectOption('#selected', part);
    await p.goto(base);
    await p.locator('.moon-invitation').waitFor();
    const start = p.url();
    await p.evaluate(() => localStorage.setItem('paper-couture:evening:1', 'keep'));
    await click('.moon-invitation');
    await ready();
    const url = p.url();
    const initial = await state();
    assert.deepEqual(
      initial.items.map((i) => i.foldRecipe.design),
      ['chima', 'jeogori'],
    );
    assert.deepEqual(
      initial.items.map((i) => i.paperSize.sideCm),
      [20.5, 21],
    );
    assert.equal(
      await p.locator('#flies').evaluate((c) => getComputedStyle(c).backgroundColor),
      'rgba(0, 0, 0, 0)',
    );
    const first = await pixels();
    await shot('persimmon');
    await p.screenshot({ path: out + '/workshop.jpg', fullPage: true });
    await click('#silk1');
    await shot('jade');
    assert.deepEqual(await ids(), ['moon-midnight', 'moon-jade']);
    await click('#silk2');
    await shot('peach');
    assert.deepEqual(await ids(), ['moon-lilac', 'moon-shell']);
    await click('[data-change=chima]');
    await click('#silk1');
    assert.deepEqual(await ids(), ['moon-midnight', 'moon-shell']);
    await click('[data-change=jeogori]');
    await click('#silk0');
    assert.deepEqual(await ids(), ['moon-midnight', 'moon-ivory']);
    await shot('mixed');
    await click('#undo');
    assert.deepEqual(await ids(), ['moon-midnight', 'moon-shell']);
    await click('#hang-set');
    assert.deepEqual(await hung(), { chima: true, jeogori: true });
    assert.equal(await p.evaluate(() => moonGarden.hit(1023, 305)), undefined);
    assert.equal(await p.evaluate(() => moonGarden.hit(1010, 350)), 'jeogori');
    assert.equal(await p.evaluate(() => moonGarden.hit(1010, 578)), 'chima');
    await shot('stand');
    const saved = await pixels();
    await p.reload();
    await ready();
    assert.deepEqual(await ids(), ['moon-midnight', 'moon-shell']);
    assert.equal((await pixels()) === saved, true, 'Saved photograph must survive reload');
    await choose('jeogori');
    await click('[data-nudge=left]');
    assert.equal((await state()).loose.jeogori.x, 998);
    await click('#undo');
    for (const [i, part] of ['chima', 'jeogori'].entries()) {
      await choose(part);
      await click('#smaller');
      await click('#resize button[type=submit]');
      assert.equal((await state()).items[i].paperSize.sideCm, initial.items[i].paperSize.sideCm - 1);
      assert((await hung())[part]);
      await click('#undo');
      await click('#refold');
      const frame = p.frameLocator('.refold-table iframe');
      await frame.getByLabel('Folding steps').waitFor();
      assert.equal(
        await p.locator('.refold-table iframe').evaluate((f) => f.contentWindow.paperCouture.controller.count),
        [5, 4][i],
      );
      await frame.getByRole('radio', { name: 'Oat linen', exact: true }).click();
      await button('Fold and return').click();
      await p.locator('.refold-table').waitFor({ state: 'detached' });
      assert.equal((await ids())[i], 'oat-linen');
      assert((await hung())[part]);
      await click('#undo');
      await click('#dress');
      assert((await state()).worn[part]);
    }
    await click('#reset');
    assert.equal((await pixels()) === first, true);
    const point = async (part) => p.evaluate((part) => moonGarden.garmentCentre(part), part);
    async function drag(a, b) {
      const c = p.locator('#garden');
      await c.scrollIntoViewIfNeeded();
      const r = await c.boundingBox();
      const at = ({ x, y }) => [r.x + (x * r.width) / 1200, r.y + (y * r.height) / 900];
      await p.mouse.move(...at(a));
      await p.mouse.down();
      await p.mouse.move(...at(b), { steps: 5 });
      await p.mouse.up();
    }
    const target = await point('jeogori');
    await drag(target, { x: 1021, y: 397 });
    assert((await hung()).jeogori);
    await drag(await point('jeogori'), target);
    assert((await state()).worn.jeogori);
    // Bring a real square through the personal-paper importer, save an outfit and restore it.
    await choose('jeogori');
    await click('#my-papers');
    const field = (key) => p.locator('dialog.pc-papers[open] [data-pc="' + key + '"]');
    const cloth = await p.evaluate(() => {
      const square = document.createElement('canvas');
      square.width = square.height = 160;
      const g = square.getContext('2d');
      g.fillStyle = '#56785a';
      g.fillRect(0, 0, 160, 160);
      g.fillStyle = '#fce4bc';
      g.beginPath();
      g.arc(80, 80, 26, 0, Math.PI * 2);
      g.fill();
      return square.toDataURL();
    });
    await field('file').setInputFiles({
      name: 'dot.png',
      mimeType: 'image/png',
      buffer: Buffer.from(cloth.split(',')[1], 'base64'),
    });
    await field('notice').filter({ hasText: 'Image kept locally' }).waitFor();
    await field('apply').click();
    await p.locator('dialog.pc-papers').waitFor({ state: 'detached' });
    const custom = await ids();
    assert.match(custom[1], /^personal-/);
    await click('#lookbook');
    await p.locator('dialog[open] form input').fill('Evening dots');
    await button('Save look').click();
    await button('Restore look').waitFor();
    await click('.lb-close');
    await click('#reset');
    await p.reload();
    await ready();
    await click('#lookbook');
    await p.getByRole('button', { name: 'Evening dots', exact: true }).click();
    await button('Restore look').click();
    assert.deepEqual(await ids(), custom);
    await click('#undo');
    assert.equal((await pixels()) === first, true);
    await click('#lantern');
    await shot('lantern');
    assert((await state()).doll.x < initial.doll.x);
    await click('#moon');
    await shot('moon');
    assert.equal((await state()).doll.depth, 1);
    assert.equal(await p.evaluate(() => moonGarden.occludes(120, 705)), true);
    await click('#flat');
    assert.equal(await p.evaluate(() => moonGarden.occludes(120, 705)), false);
    await click('#stage');
    await click('#reset');
    await click('#light');
    const [download] = await Promise.all([p.waitForEvent('download'), click('#photo')]);
    assert.equal(download.suggestedFilename(), 'moon-garden-stage.png');
    assert(fs.readFileSync(await download.path()).equals(Buffer.from(first.split(',')[1], 'base64')));
    await click('#light');
    for (const width of [820, 390, 320]) {
      await p.setViewportSize({ width, height: 920 });
      await p.evaluate(() => scrollTo(0, 0));
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + width);
      await p.screenshot({ path: out + '/layout-' + width + '.png', fullPage: true });
    }
    await p.setViewportSize({ width: 1330, height: 900 });
    for (const [selector, expected] of [
      ['#fold-jacket', ['jeogori', 'moon-ivory', 4]],
      ['#workshop', ['chima', 'moon-persimmon', 5]],
    ]) {
      await click(selector);
      await p.waitForFunction(() => window.paperCouture);
      assert.deepEqual(
        await p.evaluate(() => [paperCouture.garmentId, paperCouture.paperId, paperCouture.controller.count]),
        expected,
      );
      await p.goto(url);
      await ready();
    }
    assert.equal(await p.evaluate(() => localStorage.getItem('paper-couture:evening:1')), 'keep');
    await click('#back');
    await p.locator('.moon-invitation').waitFor();
    assert.equal(new URL(p.url()).origin, new URL(start).origin);
    assert.deepEqual(errors, []);
    console.log(
      'Moon Garden passed · both folds and Refold, hanging, paper mixing, picking, walks, Undo, reload, photo, layouts and workshop.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
