// Every scene that wears the Oat Cross-wrap top, with its classic or deeper
// shoulders and its outer layer (coat or capelet) worn or laid aside: workshop
// photographs and their shoulder measurements. Each board is the scene's
// shipped board with only the top's folded sheet and recipe set explicitly:
// classic from the frozen historical garments, deeper from the shoulder study's
// capture, both the same Oat linen fold at 18 cm. So a rebuilt scene never
// changes what this comparison calls classic. Ownership is read from the board
// itself: each point is tested against the outer layer's paper, the top's paper
// and her card. Run against a production build with BASE_URL, PLAYWRIGHT_MODULE
// and CHROMIUM_EXECUTABLE_PATH (SCENES to choose); photographs and report.json
// go to OUT_DIR.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const out = process.env.OUT_DIR || '/tmp/wrap-shoulders-first-tracks';
const root = path.join(__dirname, '..');
const deeper = JSON.parse(fs.readFileSync(path.join(root, 'studies/plum-shoulder/deeper-shoulder-top.json'), 'utf8'));
const classic = JSON.parse(fs.readFileSync(path.join(root, 'studies/plum-stage/historical-garments.json'), 'utf8')).items[0];
const TOPS = { classic: { snapshot: classic.snapshot, foldRecipe: { design: 'wrap-top', shoulder: 'classic' } }, deeper: { snapshot: deeper, foldRecipe: { design: 'wrap-top', shoulder: 'deeper' } } };
// Each scene's outer layer, and whether its fresh arrangement wears it.
const ALL = [
  { id: 'the-first-plum-blossom', outer: 'Open-front capelet', worn: false, layer: 'capelet' },
  { id: 'plum-garden', outer: 'Open-front capelet', worn: false, layer: 'capelet' },
  { id: 'plum-garden-edge', outer: 'Open-front capelet', worn: false, layer: 'capelet' },
  { id: 'first-tracks', outer: 'Swing coat', worn: true, layer: 'coat' },
  { id: 'first-tracks-behind', outer: 'Swing coat', worn: true, layer: 'coat' },
  { id: 'first-tracks-in-front', outer: 'Swing coat', worn: true, layer: 'coat' },
];
const SCENES = process.env.SCENES ? ALL.filter(s => process.env.SCENES.split(',').includes(s.id)) : ALL;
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
    for (const sc of SCENES) for (const shoulder of ['classic', 'deeper']) for (const coat of ['on', 'off']) {
      const board = JSON.parse(fs.readFileSync(path.join(root, `src/scenes/${sc.id}.board.json`), 'utf8')), top = board.items[0], worn = board.items.find(i => i.title.startsWith(sc.outer));
      assert.equal(top.title, 'Cross-wrap top · Oat linen'); assert.equal(top.paperSize.sideCm, 18);
      Object.assign(top, structuredClone(TOPS[shoulder]));
      if (coat === 'off' && sc.worn) { worn.x = 1.45; worn.y = 1.05; } // laid aside on the board, clear of her
      await page.goto(new URL('?studio=1', base).href);
      await page.evaluate(v => localStorage.setItem('paper-couture.pinboard.v1', JSON.stringify(v)), board);
      await page.reload(); await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
      await page.getByRole('button', { name: /^View board/ }).click(); await page.waitForFunction(n => paperCouture.pinboard.state.items.length === n, board.items.length);
      if (coat === 'on' && !sc.worn) await page.getByRole('button', { name: `Try the ${sc.layer} on`, exact: true }).click();
      const grid = await page.evaluate(([topId, coatId]) => {
        const p = paperCouture.pinboard, d = p.decor, g = d.guideInfo('one'), s = g.baseScale * g.pose.scale, T = p.groups.get(topId), C = p.groups.get(coatId), step = .004;
        const x0 = g.pose.x - .75 * s, rows = [];
        for (let y = g.pose.y + 1.15 * s; y >= g.pose.y + .25 * s; y -= step) { let row = ''; for (let x = x0; x <= g.pose.x + .75 * s; x += step) row += (d.paperOver(x, y, C) ? 4 : 0) + (d.paperOver(x, y, T) ? 2 : 0) + (d.guideAt(x, y) ? 1 : 0); rows.push(row); }
        return { rows, step: step / s, x0, pose: g.pose };
      }, [top.id, worn.id]);
      report[`${sc.id}/${shoulder}-${sc.layer}-${coat === 'on' ? 'on' : 'aside'}`] = measure(grid, coat === 'on');
      if (process.env.DUMP) fs.writeFileSync(path.join(out, `${sc.id}-${shoulder}-${sc.layer}-${coat === 'on' ? 'on' : 'aside'}.grid.json`), JSON.stringify(grid));
      const pending = page.waitForEvent('download'); await page.evaluate(() => paperCouture.pinboard.exportPNG());
      await (await pending).saveAs(path.join(out, `${sc.id}-${shoulder}-${sc.layer}-${coat === 'on' ? 'on' : 'aside'}.png`));
    }
    fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report));
    // What the default rests on, scene by scene.
    for (const sc of SCENES) {
      const r = k => report[`${sc.id}/${k}`], aside = `${sc.layer}-aside`, on = `${sc.layer}-on`;
      assert.ok(r(`classic-${aside}`).topBeyondArmCm > .7 && Math.abs(r(`deeper-${aside}`).topBeyondArmCm) < .3, `${sc.id}: with the ${sc.layer} aside, the deeper top follows her arms`);
      // A capelet fitted at her neck lies about 0.2 cm inside her arm line, so a hairline of the deeper top can remain beside it.
      assert.ok(r(`deeper-${on}`).oatBeyondCoatCm2 <= .25 * r(`classic-${on}`).oatBeyondCoatCm2 && r(`deeper-${on}`).oatBeyondCoatCm2 < 6, `${sc.id}: with the ${sc.layer} on, far less Oat beyond it`);
      for (const k of [aside, on]) assert.ok(Math.abs(r(`deeper-${k}`).cardAtShouldersCm2 - r(`classic-${k}`).cardAtShouldersCm2) < 1, `${sc.id}: no new bare card at the shoulders`);
    }
    assert.deepEqual(errors, []);
    console.log(`PASS Cross-wrap shoulders in ${SCENES.map(s => s.id).join(', ')}: with the outer layer aside the deeper top follows her arm line; with it on, far less Oat shows beyond it (none beyond a coat); no new bare card.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
