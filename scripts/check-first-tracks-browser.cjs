// Try on a mitten through the board's normal controls and follow the bootprints.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
    const button = name => page.getByRole('button', { name, exact: true });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const state = () => page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state)));
    const openBoard = () => page.getByRole('button', { name: /^View board/ }).click();
    async function drag(from, to) {
      const canvas = await page.locator('.pinboard-canvas').boundingBox();
      const { width, height } = await page.evaluate(() => {
        const b = paperCouture.pinboard.layout;
        return { width: b.width, height: b.height };
      });
      const screen = p => [canvas.x + (.5 + p.x / width) * canvas.width, canvas.y + (.5 - p.y / height) * canvas.height];
      await page.mouse.move(...screen(from)); await page.mouse.down();
      await page.mouse.move(...screen(to), { steps: 5 }); await page.mouse.up();
    }
    await page.goto(base);
    await openBoard();
    await button('Open First Tracks').click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 6);
    const start = await state();
    const outfit = await page.evaluate(() => {
      const b = paperCouture.pinboard;
      const mitten = b.state.items.find(i => i.title.startsWith('Right mitten'));
      const bounds = b.selection.box.clone().setFromObject(b.groups.get(mitten.id), true);
      const hand = b.decor.guideHands('one')[1];
      return { held: b.dollCarry('one').items.map(i => i.id), mitten: mitten.id,
        from: { x: (bounds.min.x+bounds.max.x)/2, y:(bounds.min.y+bounds.max.y)/2 },
        hand: { x: hand.x, y: hand.y }, doll: b.decor.guideInfo('one').pose };
    });
    assert.equal(outfit.held.length, 5);
    assert(!outfit.held.includes(outfit.mitten));
    await drag(outfit.from, outfit.hand);
    const dressed = await state();
    assert.equal(await page.evaluate(() => paperCouture.pinboard.dollCarry('one').items.length), 6);
    assert.deepEqual(dressed.items.filter(i => i.id !== outfit.mitten), start.items.filter(i => i.id !== outfit.mitten));
    await drag({ x: outfit.doll.x, y: outfit.doll.y + 1.36 }, { x: outfit.doll.x + .55, y: outfit.doll.y + 1.36 });
    const walking = await state();
    for (const piece of dressed.items) {
      const moved = walking.items.find(i => i.id === piece.id);
      assert(Math.abs(moved.x - piece.x - .55) < .02, piece.title + ' went with her');
      assert(Math.abs(moved.y - piece.y) < .02);
    }
    assert.deepEqual(walking.appearance.scenery, start.appearance.scenery);
    await button('Undo').click();
    assert.deepEqual(await state(), dressed);
    await button('Undo').click();
    assert.deepEqual((await state()).items, start.items);
    await page.reload();
    await openBoard();
    assert.deepEqual((await state()).items, start.items);
    assert.deepEqual(errors, []);
    console.log('First Tracks: pick the mitten up from the snow and fit it to the bare hand. Both boots, mittens, skirt and coat travel with her. The snow stays on the board; both drags undo and the opening outfits survive reload.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
