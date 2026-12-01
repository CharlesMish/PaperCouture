// A saved winter coat opens around the card and leaves its underlayers selectable.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const button = name => page.getByRole('button', { name, exact: true });
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    const state = () => page.evaluate(() => structuredClone(paperCouture.pinboard.state));
    const details = () => page.evaluate(() => {
      const board = paperCouture.pinboard;
      const coat = board.state.items.find(item => item.title.startsWith('Swing coat'));
      const top = board.state.items.find(item => item.title.startsWith('Cross-wrap top'));
      const skirt = board.state.items.find(item => item.title.startsWith('Pleated skirt'));
      const group = board.groups.get(coat.id), geometry = group.children[0].geometry;
      const backing = board.decor.wornPanels.root.children.find(part => part.userData.boardId === coat.id);
      const neck = board.decor.guideInfo('one').pose;
      const covering = (x, y) => {
        const fronts = [coat, top, skirt].filter(item => board.decor.paperOver(x, y, board.groups.get(item.id))).map(item => item.id);
        if (fronts.length) return fronts;
        const back = board.decor.visibleBackAt(board.decor.ray);
        return back ? [back.object.parent.userData.boardId] : [];
      };
      return { id: coat.id, x: coat.x, y: coat.y, top: top.id, skirt: skirt.id,
        worn: !!backing?.visible, fullCount: geometry.getAttribute('uv').count, frontCount: geometry.getIndex()?.count,
        atTop: covering(neck.x, neck.y + .5), atSkirt: covering(neck.x, neck.y - .6),
        atFront: covering(neck.x - .4, neck.y - .4) };
    });
    async function screen(x, y) {
      const canvas = await page.locator('.pinboard-canvas').boundingBox();
      const layout = await page.evaluate(() => ({ width: paperCouture.pinboard.layout.width, height: paperCouture.pinboard.layout.height }));
      return { x: canvas.x + (.5 + x / layout.width) * canvas.width, y: canvas.y + (.5 - y / layout.height) * canvas.height };
    }
    async function drag(x, y, dx, dy) {
      const from = await screen(x, y), to = await screen(x + dx, y + dy);
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 5 }); await page.mouse.up();
    }
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.scene-entrance').getByRole('button', { name: 'Open First Tracks', exact: true }).click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 7);
    const start = await state(), coat = await details();
    assert(coat.worn, 'The saved coat fits as the scene opens');
    assert(coat.frontCount < coat.fullCount, 'The retained backing is behind the card');
    assert.deepEqual(coat.atTop, [coat.top], 'The Oat top is visible through the upper opening');
    assert.deepEqual(coat.atSkirt, [coat.skirt], 'The skirt is visible through the lower opening');
    assert(coat.atFront.includes(coat.id), 'The actual folded front remains on top');
    const atTop = await screen(-.54, .4);
    await page.mouse.click(atTop.x, atTop.y);
    assert.equal((await state()).selected, coat.top, 'The opening lets the player select the top');
    await drag(coat.x - .4, coat.y - .4, 1.5, 0);
    let moved = await details();
    assert(!moved.worn, 'Lifting the front away restores the full square');
    assert.equal(moved.frontCount, undefined);
    assert.deepEqual((await state()).items.filter(item => item.id !== coat.id), start.items.filter(item => item.id !== coat.id));
    await button('Undo').click();
    assert((await details()).worn);
    await button('Try the coat on').click();
    assert((await details()).worn, 'The fitting button seats the same coat');
    if (process.env.CAPTURE_DIR) {
      fs.mkdirSync(process.env.CAPTURE_DIR, { recursive: true });
      await page.locator('.board-finish').evaluate(element => element.open = true);
      await button('Photograph').click();
      const download = page.waitForEvent('download'); await button('Save photograph').click();
      await (await download).saveAs(path.join(process.env.CAPTURE_DIR, 'winter-coat-worn.png'));
      await button('Back to arranging').click();
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await button('Continue my board').click();
    assert((await details()).worn, 'Reload restores the fitted layers');
    assert.deepEqual(errors, []);
    console.log('Swing coat opens around the neck, reveals a selectable top and skirt, restores its backing when lifted off, and survives fitting, Undo and reload.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
