// Dress the printer, hang the matching proof beside her, and move her away.
// Run against a served build using BASE_URL. CAPTURE_DIR optionally keeps the two boards.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const recipe = require('../src/scenes/at-the-print-fair.recipe.json');

async function play(page) {
  const button = name => page.getByRole('button', { name, exact: true });
  const canvas = page.locator('.pinboard-canvas');
  const board = () => page.evaluate(() => structuredClone(paperCouture.pinboard.state));
  const wears = () => page.evaluate(() => {
    const b = paperCouture.pinboard;
    return b.dollCarry('one').items.map(({id}) => b.state.items.find(i => i.id === id).title.split(' · ')[0]).sort();
  });
  const { x, y } = recipe.dolls.one;
  async function drag(fromX, fromY, toX, toY) {
    const area = await canvas.boundingBox();
    const { width, height } = await page.evaluate(() => paperCouture.pinboard.layout);
    const px = n => area.x + (.5 + n / width) * area.width;
    const py = n => area.y + (.5 - n / height) * area.height;
    await page.mouse.move(px(fromX), py(fromY));
    await page.mouse.down();
    await page.mouse.move(px(toX), py(toY), { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => !paperCouture.pinboard.drag);
  }
  async function capture(name) {
    if (!process.env.CAPTURE_DIR) return;
    fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
    await page.locator('.board-finish').evaluate(el => el.open = true);
    await button('Photograph').click();
    await canvas.screenshot({path: path.join(process.env.CAPTURE_DIR, name + '.png')});
    await button('Back to arranging').click();
  }
  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:4173');
  await page.getByRole('button', {name: /^View board/}).click();
  await button('Open At the Print Fair').click();
  await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
  const opened = await board();
  assert.deepEqual(await wears(), ['Camp-collar shirt', 'Wrap skirt']);
  const apron = opened.items.find(item => item.title.startsWith('Bib apron'));
  assert.equal(apron.refold.design, 'apron');
  assert.equal(apron.snapshot.materials.find(m => m.paper?.side === 'front').paper.turns, 2);
  await capture('print-fair-opening');
  const sample = recipe.pieces.find(p => p.name === 'apron');
  await drag(sample.laid.x, y + sample.y, x, y + sample.y);
  assert.deepEqual(await wears(), ['Bib apron', 'Camp-collar shirt', 'Wrap skirt']);
  const hands = await page.evaluate(() => {
    const b = paperCouture.pinboard;
    return b.decor.guideHands('one').filter(({x, y}) =>
      b.decor.guideAt(x, y) === 'one' && ![...b.groups.values()].some(piece => b.decor.paperOver(x, y, piece)));
  });
  assert.equal(hands.length, 2, 'The apron leaves both hands exposed');
  const upper = opened.appearance.scenery.find(p => p.kind === 'upper-proof');
  const line = opened.appearance.scenery.find(p => p.kind === 'proof-line');
  const lineAtDoll = line.y - .08 * (1 - ((x - line.x) / 1.66) ** 2);
  await drag(upper.x, upper.y, x, lineAtDoll - .37);
  const hung = await board();
  const proof = hung.appearance.scenery.find(p => p.id === upper.id);
  assert.ok(Math.abs(proof.x - x) < .025 && Math.abs(proof.y + .37 - lineAtDoll) < .025, 'Proof hangs over the maker');
  assert.deepEqual(hung.appearance.scenery.filter(p => p.id !== upper.id), opened.appearance.scenery.filter(p => p.id !== upper.id));
  await capture('print-fair-dressed');
  await drag(x, y + 1.34, x + .3, y + 1.34);
  const walked = await board();
  assert.deepEqual(walked.appearance.scenery, hung.appearance.scenery, 'The line and both clipped proofs stay put');
  for (const [index, item] of walked.items.entries()) {
    assert.ok(Math.abs(item.x - hung.items[index].x - .3) < .025, item.title + ' travels with the printer');
  }
  await page.reload();
  await page.getByRole('button', {name: /^View board/}).click();
  assert.deepEqual(await board(), walked);
  console.log('Print fair: dress the maker, hang the matching proof, carry her outfit, and restore the arrangement.');
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await play(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
