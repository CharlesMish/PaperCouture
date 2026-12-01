// Dress the printer, hang the matching proof beside her, and move her away.
// Run against a served build using BASE_URL. CAPTURE_DIR optionally keeps the two boards.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const recipe = require('../src/scenes/at-the-print-fair.recipe.json');

async function photograph(page, name, button = 'Save PNG') {
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: button, exact: true }).click();
  const data = fs.readFileSync(await (await downloading).path());
  if (process.env.CAPTURE_DIR) {
    fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.CAPTURE_DIR, name + '.png'), data);
  }
  return data;
}

// Read the exported board so this covers the material, the folded hem and the
// orientation of the proof on the line. The coral rules frame all three wave rows.
async function checkWaveBands(page, apronId, proofKind) {
  const data = await photograph(page, proofKind);
  const bands = await page.evaluate(async ({ png, apronId, proofKind }) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + png;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const b = paperCouture.pinboard;
    const proof = b.state.appearance.scenery.find(p => p.kind === proofKind);
    const bodies = [b.groups.get(apronId), b.decor.sceneryInfo(proof.id).object.getObjectByName('proof')];
    return bodies.map(body => {
      const box = b.selection.box.clone().setFromObject(body, true);
      const x = Math.round((.5 + (.6 * box.min.x + .4 * box.max.x) / b.layout.width) * image.width);
      const y = Math.round((.5 - box.max.y / b.layout.height) * image.height);
      const h = Math.round((box.max.y - box.min.y) / b.layout.height * image.height);
      const pixels = ctx.getImageData(x, y, 1, h).data;
      const rules = [];
      let previous = -10;
      for (let row = 0; row < h; row++) {
        const i = row * 4, red = pixels[i];
        if (red > 105 && red > pixels[i + 1] * 1.6 && red > pixels[i + 2] * 1.8) {
          if (row - previous > 2) rules.push(row / h);
          previous = row;
        }
      }
      // The flipped hem can have a third coral rule, printed on the reverse.
      return { first: rules[0], last: rules[1] };
    });
  }, { png: data.toString('base64'), apronId, proofKind });
  console.log(proofKind, bands);
  for (const [index, { first, last }] of bands.entries()) {
    const where = index ? 'proof on the line' : 'folded apron';
    assert.ok(last - first > .17, `${proofKind}: both coral rules and the full band on the ${where}: ${first}–${last}`);
    const middle = (first + last) / 2;
    assert.ok(proofKind === 'upper-proof' ? middle < .4 : middle > .53, `${proofKind}: band on the ${where} at ${middle}`);
  }
}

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
    await page.locator('.board-finish').evaluate(el => el.open = true);
    await button('Photograph').click();
    await photograph(page, name, 'Save photograph');
    await button('Back to arranging').click();
  }
  await page.goto(new URL('?studio=1', process.env.BASE_URL || 'http://127.0.0.1:4173').href);
  await page.getByRole('button', {name: /^View board/}).click();
  await button('Open At the Print Fair').click();
  await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);
  const opened = await board();
  assert.deepEqual(await wears(), ['Camp-collar shirt', 'Wrap skirt']);
  const apron = opened.items.find(item => item.title.startsWith('Bib apron'));
  assert.equal(apron.foldRecipe.design, 'apron');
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
  await checkWaveBands(page, apron.id, 'upper-proof');
  await page.getByLabel('Selected board piece').selectOption(apron.id);
  await button('Refold this apron').click();
  const frame = page.frameLocator('iframe[title="Refold this apron"]');
  const choose = name => frame.getByRole('button', { name, exact: true });
  await choose('Position print').click();
  await choose('Waves above the hem').click();
  assert.equal(await choose('Waves above the hem').getAttribute('aria-pressed'), 'true');
  await choose('Done').click();
  const table = await (await page.locator('iframe[title="Refold this apron"]').elementHandle()).contentFrame();
  const total = await table.evaluate(() => paperCouture.timeline.ops.length);
  for (let step = 0; step < total; step++) {
    await frame.getByLabel('Folding steps').locator('.btn-primary').click();
    await table.waitForFunction(s => !paperCouture.controller.moving && paperCouture.controller.step === s + 1, step);
  }
  await choose('Put apron back').click();
  await page.locator('iframe[title="Refold this apron"]').waitFor({state: 'detached'});
  await checkWaveBands(page, apron.id, 'lower-proof');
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
