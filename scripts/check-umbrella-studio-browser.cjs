// Run against Vite dev: the canonical capture is imported into the same browser
// so the studio, refold and board-toggle sources can be compared byte for byte.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const out = process.env.CAPTURE_DIR;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    for (const state of ['open', 'closed']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true });
      const page = await context.newPage();
      page.setDefaultTimeout(60000);
      const errors = [];
      page.on('pageerror', error => errors.push(String(error)));
      const url = new URL('/', base);
      url.search = new URLSearchParams({ design: 'umbrella', umbrella: state, paper: 'asanoha', step: '99', view: 'display' });
      await page.goto(url.href);
      assert.equal(await page.getByLabel('Garment design', {exact:true}).inputValue(), 'umbrella', 'A direct study/refold link still has a named selection');
      await page.getByRole('button', { name: 'Pinboard', exact: true }).click();
      await page.getByLabel('Starting square size', { exact: true }).selectOption('20');
      await page.getByRole('button', { name: 'Pin current piece', exact: true }).click();
      const report = await page.evaluate(async state => {
        const item = paperCouture.pinboard.state.items.at(-1);
        const { captureUmbrella, umbrellaGrip } = await import('/src/board/umbrella.ts');
        const paper = item.snapshot.materials.find(material => material.paper?.id === 'asanoha' && material.paper.side === 'front').paper;
        const canonical = captureUmbrella(paper, 20, state);
        return {
          size: item.paperSize,
          pattern: item.foldRecipe,
          same: JSON.stringify(canonical.snapshot) === JSON.stringify(item.snapshot),
          grip: umbrellaGrip(item),
          expectedGrip: canonical.grip,
          papers: [...new Set(item.snapshot.materials.flatMap(material => material.paper ? [material.paper.id] : []))],
        };
      }, state);
      assert.deepEqual(report.size, { sideCm: 20, companionCm: [16] });
      assert.deepEqual(report.pattern, { design: 'umbrella', umbrella: state });
      assert.deepEqual(report.papers.sort(), ['asanoha', 'slate-grain']);
      assert.equal(report.same, true, 'Studio and canonical refold captures match byte for byte');
      assert.deepEqual(report.grip, report.expectedGrip);
      assert(Number.isFinite(report.grip.x) && Number.isFinite(report.grip.y));
      await page.getByRole('button', { name: state === 'open' ? 'Close umbrella' : 'Open umbrella', exact: true }).waitFor();
      if (out) {
        fs.mkdirSync(out, { recursive: true });
        await page.getByText('Finish & photograph', { exact: true }).click();
        await page.getByLabel('Board surface', { exact: true }).selectOption('natural');
        await page.getByRole('button', { name: 'Photograph', exact: true }).click();
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          page.getByRole('button', { name: 'Save photograph', exact: true }).click(),
        ]);
        await download.saveAs(path.join(out, `umbrella-${state}.png`));
      }
      assert.deepEqual(errors, []);
      console.log(`${state}: real studio capture, two paper squares, saved arrangement, exact canonical geometry and grip passed.`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
