// First Tracks with the Cross-wrap top's classic or deeper shoulders, the coat
// worn or laid aside: four workshop photographs and their shoulder
// measurements. The board is the shipped First Tracks board with only the top's
// folded sheet (and recipe) exchanged for the deeper top of the Plum shoulder
// study, which is the same Oat linen fold at 18 cm. Ownership is read from the
// board itself: each point is tested against the coat's paper, the top's paper
// and her card. Run against a production build with BASE_URL, PLAYWRIGHT_MODULE
// and CHROMIUM_EXECUTABLE_PATH; photographs and report.json go to OUT_DIR.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const out = process.env.OUT_DIR || '/tmp/wrap-shoulders-first-tracks';
const root = path.join(__dirname, '..');
const scene = JSON.parse(fs.readFileSync(path.join(root, 'src/scenes/first-tracks-in-front.board.json'), 'utf8'));
const deeper = JSON.parse(fs.readFileSync(path.join(root, 'studies/plum-shoulder/deeper-shoulder-top.json'), 'utf8'));
const CM = 1.75 / 3.375 * 100; // cm per board unit at her 1.75 m scale
fs.mkdirSync(out, { recursive: true });

function measure({ rows, step, x0, pose }, coatOn) {
  const a = rows.map(row => [...row].map(Number)), H = a.length, W = a[0].length, cx = Math.round((pose.x - x0) / step), u = v => Math.round(v / step);
  const has = (i, j, bit) => (a[i][j] & bit) > 0, COAT = 4, TOP = 2, DOLL = 1;
  // Walk out from her centre line to the first point of a layer, then along it to its outer edge.
  const edge = (i, side, bit) => { let j = cx; while (j >= 0 && j < W && !has(i, j, bit)) j += side; let last = null, gap = 0;
    for (; j >= 0 && j < W; j += side) { if (has(i, j, bit)) { last = j; gap = 0; } else if (++gap > 2) break; } return last; };
  const r0 = a.findIndex(row => row.some(v => v & TOP)), proud = [];
  for (let i = r0 + u(.04); i < r0 + u(.26); i++) for (const side of [-1, 1]) {
    const t = edge(i, side, TOP), d = edge(i, side, DOLL); if (t !== null && d !== null) proud.push((t - d) * side * step * CM);
  }
  let beyond = 0, card = 0;
  for (let i = 0; i < H; i++) for (const side of [-1, 1]) {
    if (!coatOn) break;
    let e = null; for (let j = cx; j >= 0 && j < W; j += side) if (has(i, j, COAT)) e = j;
    if (e === null) continue;
    for (let j = e + side; j >= 0 && j < W; j += side) if (has(i, j, TOP) && !has(i, j, COAT)) beyond++;
  }
  for (let i = Math.max(0, r0 - u(.06)); i <= r0 + u(.10); i++) for (let j = 0; j < W; j++) {
    const x = Math.abs(j - cx); if (x >= u(.14) && x <= u(.45) && has(i, j, DOLL) && !has(i, j, TOP) && !has(i, j, COAT)) card++;
  }
  const area = (step * CM) ** 2;
  return { topBeyondArmCm: +(proud.reduce((s, v) => s + v, 0) / proud.length).toFixed(2), oatBeyondCoatCm2: coatOn ? +(beyond * area).toFixed(2) : null, cardAtShouldersCm2: +(card * area).toFixed(2) };
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true })).newPage();
    page.setDefaultTimeout(60000);
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    const report = {};
    for (const shoulder of ['classic', 'deeper']) for (const coat of ['on', 'off']) {
      const board = structuredClone(scene), top = board.items[0], worn = board.items.find(i => i.title.startsWith('Swing coat'));
      assert.equal(top.title, 'Cross-wrap top · Oat linen');
      if (shoulder === 'deeper') { top.snapshot = { ...top.snapshot, geometries: deeper.geometries }; top.foldRecipe = { design: 'wrap-top', shoulder: 'deeper' }; }
      if (coat === 'off') { worn.x = 1.45; worn.y = 1.05; } // laid aside on the board, clear of her
      await page.goto(new URL('?studio=1', base).href);
      await page.evaluate(v => localStorage.setItem('paper-couture.pinboard.v1', JSON.stringify(v)), board);
      await page.reload(); await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
      await page.getByRole('button', { name: /^View board/ }).click(); await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 7);
      const grid = await page.evaluate(([topId, coatId]) => {
        const p = paperCouture.pinboard, d = p.decor, g = d.guideInfo('one'), s = g.baseScale * g.pose.scale, T = p.groups.get(topId), C = p.groups.get(coatId), step = .004;
        const x0 = g.pose.x - .75 * s, rows = [];
        for (let y = g.pose.y + 1.15 * s; y >= g.pose.y + .25 * s; y -= step) { let row = ''; for (let x = x0; x <= g.pose.x + .75 * s; x += step) row += (d.paperOver(x, y, C) ? 4 : 0) + (d.paperOver(x, y, T) ? 2 : 0) + (d.guideAt(x, y) ? 1 : 0); rows.push(row); }
        return { rows, step: step / s, x0, pose: g.pose };
      }, [top.id, worn.id]);
      report[`${shoulder}-coat-${coat}`] = measure(grid, coat === 'on');
      const pending = page.waitForEvent('download'); await page.evaluate(() => paperCouture.pinboard.exportPNG());
      await (await pending).saveAs(path.join(out, `first-tracks-${shoulder}-coat-${coat}.png`));
    }
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    // What the recommendation rests on.
    const r = report;
    assert.ok(r['classic-coat-off'].topBeyondArmCm > .7 && Math.abs(r['deeper-coat-off'].topBeyondArmCm) < .3, 'coat aside: the deeper top follows her arms');
    assert.equal(r['classic-coat-on'].oatBeyondCoatCm2, 0); assert.equal(r['deeper-coat-on'].oatBeyondCoatCm2, 0, 'coat on: no Oat beyond the coat either way');
    assert.ok(Math.abs(r['deeper-coat-off'].cardAtShouldersCm2 - r['classic-coat-off'].cardAtShouldersCm2) < 1, 'and no new bare card at the shoulders');
    assert.deepEqual(errors, []);
    console.log('PASS First Tracks shoulders: coat aside, the deeper top follows her arm line; coat on, neither top shows beyond the coat; no new bare card.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
