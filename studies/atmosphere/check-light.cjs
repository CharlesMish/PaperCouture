// BASE_URL=http://127.0.0.1:4173 node studies/atmosphere/check-light.cjs
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const address = process.env.BASE_URL || 'http://127.0.0.1:4173';
const dir = process.env.ARTIFACT_DIR;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--disable-accelerated-2d-canvas', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const study of process.argv.length > 2
      ? process.argv.slice(2)
      : ['pavilion', 'tracks', 'recital', 'rain-diorama']) {
      const p = await browser.newPage({ viewport: { width: 1366, height: 990 } });
      const errors = [];
      p.on('pageerror', (e) => {
        console.log(e.message.slice(0, 230));
        errors.push(e.message);
      });
      p.on('response', (r) => {
        if (r.status() >= 400) console.log(r.url(), r.status());
      });
      p.setDefaultTimeout(60000);
      await p.goto(address.replace(/\/$/, '') + '/studies/' + study + '/', { waitUntil: 'commit' });
      await p.waitForFunction(
        () => document.querySelector('#status')?.textContent && document.querySelector('.scene-light'),
      );
      const stamp = () =>
        p.evaluate(() => {
          let n = 1;
          const a = document.getElementById('garden').getContext('2d').getImageData(0, 0, 1200, 900).data;
          for (let k = 0; k < a.length; k += 11) n = Math.imul(n + a[k], 123457) >>> 0;
          return n;
        });
      const [plain, lit, run] = await p.locator('.scene-light button').all();
      const original = await stamp();
      assert(await run.isDisabled());
      await lit.click();
      const still = await stamp();
      assert.notEqual(still, original);
      if (dir) await p.locator('#garden').screenshot({ path: dir + '/light-' + study + '.jpg', quality: 92 });
      await run.click();
      await p.waitForFunction((expected) => {
        let n = 1;
        const a = document.getElementById('garden').getContext('2d').getImageData(0, 0, 1200, 900).data;
        for (let k = 0; k < a.length; k += 11) n = Math.imul(n + a[k], 123457) >>> 0;
        return n !== expected;
      }, still);
      await run.click();
      const paused = await stamp();
      await p.waitForTimeout(190);
      assert.equal(await stamp(), paused);
      await p.emulateMedia({ reducedMotion: 'reduce' });
      await p.waitForFunction(() => document.querySelector('.scene-light button:last-child').disabled);
      await plain.click();
      assert.equal(await stamp(), original);
      await lit.click();
      await p.setViewportSize({ width: 390, height: 844 });
      if (dir) await p.screenshot({ path: dir + '/light-' + study + '-mobile.jpg', quality: 92 });
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
      assert.deepEqual(errors, []);
      await p.close();
      console.log(study, 'lighting and motion checks passed');
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
