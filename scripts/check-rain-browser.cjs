// Open, carry and refold the two-square umbrella through the board controls.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const savedKey = 'paper-couture.pinboard.v1';
const umbrellaOf = board => board.items.find(item => item.foldRecipe?.design === 'umbrella');

// The last slate sheet is the separate handle. Read its baked material transform,
// then the item's board tilt, so this checks the grip independently of pinboard code.
function grip(item) {
  const part = [...item.snapshot.parts].reverse().find(part => part.kind === 'mesh'
    && item.snapshot.materials[part.material].paper?.id === 'slate-grain');
  assert(part, 'The umbrella retains its folded handle');
  const m = part.matrix, x = m[12] - .4 * m[4], y = m[13] - .4 * m[5];
  const angle = -item.tilt * Math.PI / 180;
  return { x: item.x + x * Math.cos(angle) - y * Math.sin(angle),
    y: item.y + x * Math.sin(angle) + y * Math.cos(angle) };
}
function sameGrip(actual, expected) {
  assert(Math.hypot(actual.x - expected.x, actual.y - expected.y) < 1e-6, 'The handle stays in the same hand');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const button = name => page.getByRole('button', { name, exact: true });
    const read = () => page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state)));
    const historyCount = () => page.evaluate(() => paperCouture.pinboard.history.length);
    async function photograph(name) {
      if (!process.env.CAPTURE_DIR) return;
      fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
      await page.locator('.board-finish').evaluate(section => section.open = true);
      await button('Photograph').click();
      const download = page.waitForEvent('download'); await button('Save photograph').click();
      await (await download).saveAs(path.join(process.env.CAPTURE_DIR, name + '.png'));
      await button('Back to arranging').click();
    }
    async function drag(from, to) {
      const canvas = await page.locator('.pinboard-canvas').boundingBox();
      const layout = await page.evaluate(() => ({ width: paperCouture.pinboard.layout.width, height: paperCouture.pinboard.layout.height }));
      const screen = point => [canvas.x + (.5 + point.x / layout.width) * canvas.width, canvas.y + (.5 - point.y / layout.height) * canvas.height];
      await page.mouse.move(...screen(from)); await page.mouse.down();
      await page.mouse.move(...screen(to), { steps: 5 }); await page.mouse.up();
    }
    async function changeUmbrella(state, paper) {
      await button('Refold this paper umbrella').click();
      const table = page.frameLocator('iframe[title="Refold this paper umbrella"]');
      if (paper) await table.getByRole('radio', { name: paper, exact: true }).click();
      await page.getByLabel('Jump to a fold choice').selectOption({ label: 'Umbrella' });
      await table.getByRole('button', { name: state + ' canopy', exact: true }).click();
      await button('Fold and return').click();
    }
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.scene-entrance').getByRole('button', { name: 'Open A Little Rain', exact: true }).click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 5);
    const closed = await read(), original = umbrellaOf(closed), originalGrip = grip(original);
    assert.equal(original.foldRecipe.umbrella, 'closed');
    const handAtOpen = await page.evaluate(() => { const p = paperCouture.pinboard.decor.guideHands('one')[1]; return {x:p.x,y:p.y}; });
    sameGrip(originalGrip, handAtOpen);
    assert.deepEqual(original.paperSize.companionCm, [original.paperSize.sideCm * .8]);
    await photograph('rain-closed');
    await button('Open umbrella').click();
    const opened = await read(), openUmbrella = umbrellaOf(opened);
    assert.equal(openUmbrella.foldRecipe.umbrella, 'open');
    sameGrip(grip(openUmbrella), originalGrip);
    assert.deepEqual(openUmbrella.paperSize, original.paperSize);
    assert.deepEqual(opened.items.filter(item => item.id !== original.id), closed.items.filter(item => item.id !== original.id));
    const reach = await page.evaluate(() => {
      const board = paperCouture.pinboard, hand = board.decor.guideHands('one')[0];
      return { hand: { x: hand.x, y: hand.y }, carry: board.dollCarry('one').items.map(item => item.id) };
    });
    assert.equal(reach.carry.length, 5, 'The dressed doll carries the umbrella by its handle');
    await photograph('rain-open');
    await drag(reach.hand, { x: reach.hand.x + .2, y: reach.hand.y - .08 });
    const walking = await read();
    for (const item of opened.items) {
      const moved = walking.items.find(next => next.id === item.id);
      assert(Math.abs(moved.x - item.x - .2) < .02, item.title + ' travels with her');
      assert(Math.abs(moved.y - item.y + .08) < .02, item.title + ' keeps its height relative to her');
    }
    assert.deepEqual(walking.appearance.scenery, opened.appearance.scenery);
    await button('Undo').click(); assert.deepEqual(await read(), opened);
    await page.reload({ waitUntil: 'domcontentloaded' }); await button('Continue my board').click();
    assert.deepEqual(await read(), opened, 'The open umbrella and scene survive reload');
    await page.getByLabel('Selected board piece', { exact: true }).selectOption(original.id);
    const beforeRefold = await read();
    await changeUmbrella('Closed', 'Plum scatter');
    const refolded = await read(), changed = umbrellaOf(refolded);
    assert.equal(changed.foldRecipe.umbrella, 'closed');
    assert.equal(changed.snapshot.materials.find(material => material.paper?.side === 'front').paper.id, 'plum-scatter');
    sameGrip(grip(changed), originalGrip);
    assert.deepEqual(changed.paperSize, original.paperSize, 'Canopy and handle retain their recorded starting squares');
    assert.equal(changed.id, original.id); assert.equal(changed.tilt, original.tilt);
    assert.deepEqual(refolded.items.filter(item => item.id !== original.id), beforeRefold.items.filter(item => item.id !== original.id));
    await photograph('rain-refolded');
    await button('Undo').click(); assert.deepEqual(await read(), beforeRefold);

    // A narrow folded canopy fits here on Standard. Its open canopy cannot fit
    // while keeping the same grip, so both editing routes must leave it alone.
    const edgeUmbrella = structuredClone(original);
    Object.assign(edgeUmbrella, { x: 1.25, y: 0, tilt: 0 });
    const edgeBoard = { version: 1, background: 'Linen', selected: edgeUmbrella.id, items: [edgeUmbrella] };
    await page.evaluate(({ board, key }) => localStorage.setItem(key, JSON.stringify(board)), { board: edgeBoard, key: savedKey });
    await page.reload({ waitUntil: 'domcontentloaded' }); await button('Continue my board').click();
    const beforeEdge = await read(), depth = await historyCount();
    await button('Open umbrella').click();
    assert.deepEqual(await read(), beforeEdge, 'Opening at the edge preserves the board');
    assert.equal(await historyCount(), depth, 'A refused opening adds no Undo entry');
    assert.match(await page.locator('.pinboard-dialog [role="status"]:not(.board-storage)').innerText(), /farther from the board edge/);
    await changeUmbrella('Open');
    assert(await page.locator('.refold-table').isVisible(), 'The table stays open when its result needs more room');
    assert.match(await page.locator('.refold-table [role="status"]').innerText(), /needs more room/);
    assert.deepEqual(await read(), beforeEdge, 'The blocked refold preserves the previous umbrella');
    assert.equal(await historyCount(), depth);
    await button('Cancel refold').click();
    assert.deepEqual(await read(), beforeEdge);
    assert.deepEqual(errors, []);
    console.log('A Little Rain: open canopy keeps its grip, all five pieces travel with the doll, scenery stays, and Undo/reload restore the arrangement. Refolding changes paper and canopy at the same hand with both square sizes preserved. Opening and refolding at the edge refuse without changing the board or Undo.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
