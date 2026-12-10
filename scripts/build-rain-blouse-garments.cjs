// Folds a rain study's extra garments through the app's own buttons, as
// scripts/build-scene.cjs does for a scene, and writes them beside the study.
//
//   BASE_URL=http://127.0.0.1:5199 node scripts/build-rain-blouse-garments.cjs                      writes studies/rain-blouse/garments.json
//   BASE_URL=http://127.0.0.1:5199 node scripts/build-rain-blouse-garments.cjs rain-bottom          writes studies/rain-bottom/garments.json
//   BASE_URL=http://127.0.0.1:5199 node scripts/build-rain-blouse-garments.cjs [study] --check      fails if the saved garments differ
//
// Each piece is folded from its recipe, pinned at an offered square and, where
// "resize" is set, fitted with the board's own paper-size control. The study
// places them on the doll; only the folded captures and their recipes live here.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const STUDIES = {
  'rain-blouse': [
    { name: 'blouse', fold: 'design=blouse', paper: 'slate-grain', turn: 0, square: 21 },
    { name: 'vest', fold: 'design=vest', paper: 'slate-grain', turn: 0, square: 16, resize: 17 },
  ],
  // The pleated skirt in the rain skirt's own paper, at the smallest offered square.
  'rain-bottom': [{ name: 'pleats', fold: 'design=pleats', paper: 'oat-linen', turn: 0, square: 16 }],
};
const study = process.argv.slice(2).find(a => !a.startsWith('--')) || 'rain-blouse', PIECES = STUDIES[study];
assert(PIECES, `Unknown study ${study}`);
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', target = path.join(__dirname, '..', 'studies', study, 'garments.json');
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage(), errors = [];
  page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(String(e)));
  try {
    for (const piece of PIECES) {
      await page.goto(`${base}/?${piece.fold}&paper=${piece.paper}&turn=${piece.turn}&step=99&view=display`);
      await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving && paperCouture.view.t === paperCouture.view.target && !paperCouture.displayCam.glide);
      assert(await page.evaluate(() => paperCouture.controller.finished), `${piece.name} is folded`);
      await page.getByRole('button', { name: 'Pinboard', exact: true }).click();
      await page.getByLabel('Starting square size', { exact: true }).selectOption(String(piece.square));
      await page.getByRole('button', { name: 'Pin current piece', exact: true }).click();
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: /^View board/ }).click();
    for (const [index, piece] of PIECES.entries()) if (piece.resize) {
      const id = await page.evaluate(i => paperCouture.pinboard.state.items[i].id, index);
      await page.getByLabel('Selected board piece', { exact: true }).selectOption(id);
      await page.getByLabel('Selected piece paper square in centimetres', { exact: true }).fill(String(piece.resize));
      await page.getByRole('button', { name: 'Apply paper size', exact: true }).click();
    }
    const items = await page.evaluate(() => structuredClone(paperCouture.pinboard.state.items));
    assert.equal(items.length, PIECES.length); assert.deepEqual(errors, []);
    const garments = Object.fromEntries(PIECES.map((piece, i) => {
      const { title, snapshot, foldRecipe, paperSize } = items[i];
      assert.equal(paperSize.sideCm, piece.resize ?? piece.square, `${piece.name} square`);
      assert.equal(new URLSearchParams(piece.fold).get('design'), foldRecipe.design, `${piece.name} keeps its own design`);
      return [piece.name, { title, snapshot, foldRecipe, paperSize }];
    }));
    const bytes = JSON.stringify(garments) + '\n';
    if (process.argv.includes('--check')) {
      assert.equal(bytes, fs.readFileSync(target, 'utf8'), `studies/${study}/garments.json is stale: rebuild it`);
      console.log(`${study} garments match their recipes`);
    } else { fs.writeFileSync(target, bytes); console.log(`Wrote ${path.relative(process.cwd(), target)}:`, Object.entries(garments).map(([n, g]) => `${n} ${JSON.stringify(g.foldRecipe)} ${g.paperSize.sideCm} cm`).join('; ')); }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
