// Historical readers still prove frozen geometry/materials and unknown-paper
// recovery in their original tests. Picture parity uses pre-milestone main,
// which includes 8721e1b's intentional overlap-only depth/shadow arrangement.
// Keep the old-reader PNGs as evidence; never reinterpret their saved snapshots.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

module.exports = async function checkBoardPicture(browser, seed, expected, target) {
  const url = process.env.RENDER_BASELINE_URL;
  assert(url, 'RENDER_BASELINE_URL must serve pre-milestone main cb6cfaf');
  const key = 'paper-couture.pinboard.v1';
  const context = await browser.newContext({ viewport: { width: 1180, height: 900 }, acceptDownloads: true, reducedMotion: 'reduce' });
  try {
    await context.addInitScript(({ key, seed }) => localStorage.setItem(key, seed), { key, seed });
    const page = await context.newPage(); page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    assert((await page.goto(new URL('?studio=1', url).href)).ok());
    await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving && paperCouture.sheet.front.geometry.attributes.position?.count > 0);
    await page.getByRole('button', { name: /^View board/ }).click();
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), seed);
    assert.deepEqual(await page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state))), JSON.parse(seed));
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save PNG', exact: true }).click()]);
    await download.saveAs(target);
    await page.waitForFunction(() => !paperCouture.pinboard.exporting);
    const actual = fs.readFileSync(target);
    // A failed deepEqual on multi-megabyte buffers can exhaust Node's heap while
    // formatting the diff. Hashes keep failures bounded, with both PNGs retained.
    assert.equal(sha(expected), sha(actual), 'PNG must match the pre-milestone renderer byte for byte');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
};
