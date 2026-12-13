// Exercise one repeat across a scene, the actual Refold iframe, a pair and a saved board.
// Use a local production preview or the extracted download, in an isolated profile.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const url = (s) => new URL(s, base).href;
const tile = {
  format: 'pattern-lab.tile',
  version: 1,
  repeat: { width: 240, height: 170 },
  name: 'Plum fan',
  image: {
    src:
      'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="170"><path fill="#913b55" d="M0 0h240v170H0z"/><path d="M0 0L120 85L240 0Z" fill="#f0aa44"/><circle cx="120" cy="125" r="16" fill="#fff"/></svg>',
      ),
  },
};
const front = (item) => item.snapshot.materials.find((m) => m.paper?.side === 'front').paper.id;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH,
    args: [
      '--no-sandbox',
      '--disable-accelerated-2d-canvas',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1390, height: 980 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(100000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const ready = () => page.waitForFunction(() => window.bookshopStudy && document.fonts.status === 'loaded');
    const pixels = () => page.locator('#garden').evaluate((c) => c.toDataURL());
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.bookshopStudy.getState())));
    const saved = () => page.evaluate(() => localStorage.getItem('paper-couture:bookshop:1'));
    const dialog = 'dialog.pc-papers[open]';
    const field = (key, scope = page) => scope.locator(dialog + ' [data-pc="' + key + '"]');
    const shot = async (name) => {
      if (!process.env.OUT_DIR) return;
      fs.mkdirSync(process.env.OUT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(process.env.OUT_DIR, name + '.jpg'), quality: 90 });
    };
    const open = async () => {
      await page.click('#my-papers');
      await page.locator(dialog).waitFor();
    };
    const apply = async (scope = page) => {
      await field('apply', scope).click();
      await scope.locator(dialog).waitFor({ state: 'detached' });
    };
    const select = async (name) => field('papers').getByRole('button', { name, exact: true }).click();
    await page.goto(base);
    await page.locator('.atelier-nav').getByRole('button', { name: 'My papers' }).click();
    await field('cancel').click();
    await page.locator(dialog).waitFor({ state: 'detached' });
    await page.locator('.bookshop-feature').click();
    await ready();
    const before = await state(),
      original = await pixels(),
      untouched = await saved();
    await page.selectOption('#selected', 'over');
    await open();
    await field('quarter').click();
    await field('cancel').click();
    await page.locator(dialog).waitFor({ state: 'detached' });
    assert.equal(await saved(), untouched);
    assert.equal((await pixels()) === original, true, 'cancelling a proof returns the original photograph');
    await open();
    await field('file').setInputFiles({
      name: 'fan.tile.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(tile)),
    });
    await field('notice').filter({ hasText: 'Image kept locally' }).waitFor();
    await field('name').fill('Fan in plum');
    await field('sheet').press('ArrowRight');
    const proof = page.locator(dialog + ' [data-pc="preview"][aria-busy="false"]');
    await proof.waitFor();
    assert.equal(await proof.evaluate((c) => c.toDataURL().length > 50000), true);
    await shot('my-papers');
    await apply();
    const changed = await state(),
      motif = front(changed.items[5]);
    assert.match(motif, /^personal-/);
    assert.deepEqual(changed.items[5].foldRecipe, before.items[5].foldRecipe);
    assert.deepEqual(changed.items[5].snapshot.geometries, before.items[5].snapshot.geometries);
    assert.equal((await pixels()) === original, false);
    await page.click('#undo');
    assert.deepEqual(await state(), before);
    assert.equal((await pixels()) === original, true);
    await open();
    await select('Fan in plum');
    await apply();
    const printed = await pixels();
    await page.reload();
    await ready();
    assert.equal((await pixels()) === printed, true, 'saved print renders after reload');
    await page.selectOption('#selected', 'over');
    await page.click('#refold');
    const table = page.frameLocator('.refold-table iframe');
    await table.locator('.my-papers').click();
    assert.equal(await field('name', table).inputValue(), 'Fan in plum');
    await field('quarter', table).click();
    await field('name', table).fill('Fan across');
    await apply(table);
    const rotated = await table.locator('body').evaluate(() => paperCouture.paperId);
    assert.match(rotated, /^personal-/);
    assert.notEqual(rotated, motif);
    await page.getByRole('button', { name: 'Fold and return', exact: true }).click();
    await page.locator('.refold-table').waitFor({ state: 'detached' });
    assert.equal(front((await state()).items[5]), rotated);
    assert.equal((await pixels()) === printed, false, 'the new print reaches the stage from the iframe');
    const preserved = await saved();
    await page.goto(url('studies/tracks/?lighting=on'));
    await page.waitForFunction(() => window.tracksStage);
    await page.selectOption('#selected', 'leftMitten');
    await open();
    await select('Fan across');
    await apply();
    const tracks = await page.evaluate(() => window.tracksStage.getState());
    for (const i of [5, 6]) assert.equal(front(tracks.items[i]), rotated);
    await page.goto(base);
    await page.getByRole('button', { name: 'Open The First Plum Blossom', exact: true }).click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
    const outfit = () => page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state.items)));
    const old = await outfit();
    const skirt = old.find((i) => i.title.toLowerCase().includes('skirt'));
    await page.getByLabel('Selected board piece').selectOption(skirt.id);
    await page.locator('.pinboard-dialog').getByRole('button', { name: 'My papers', exact: true }).click();
    await select('Fan in plum');
    await apply();
    assert.equal(front((await outfit()).find((i) => i.id === skirt.id)), motif);
    await page.reload();
    await page.getByRole('button', { name: 'Continue my board' }).click();
    assert.equal(front((await outfit()).find((i) => i.id === skirt.id)), motif);
    assert.equal(await saved(), preserved);
    await page.goto(base);
    await page.locator('.atelier-nav').getByRole('button', { name: 'My papers' }).click();
    await select('Fan across');
    await apply();
    await page.locator('.scene-entrance').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => paperCouture.paperId), rotated);
    assert.equal(await page.locator('.swatches [tabindex="0"]').count(), 1);
    assert.equal(new URL(page.url()).searchParams.get('paper'), rotated);
    assert.deepEqual(errors, []);
    console.log('Personal paper through Bookshop, Undo, reload, Refold, paired mittens and pinboard passed.');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 1700));
  process.exitCode = 1;
});
