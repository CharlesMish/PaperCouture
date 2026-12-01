// Prepares a scene: reads its recipe, folds and pins every piece through the app's
// own buttons in a fresh browser, places the dolls and pieces as the recipe says,
// checks the result, and writes an ordinary saved board beside the recipe.
//
//   BASE_URL=http://127.0.0.1:5199 node scripts/build-scene.cjs fish-market-saturday          writes the board
//   BASE_URL=http://127.0.0.1:5199 node scripts/build-scene.cjs fish-market-saturday --check  fails if the shipped board differs
//
// "dolls" has one doll, "one", or two, "left" and "right". A piece with "on" sits
// with its middle on that doll's centre line, "y" above her origin. Adding "laid"
// lays it out instead, with its middle at laid.x and at the height she would wear
// it, so it opens beside her. A piece "between" two dolls sits midway between their
// near hands. A piece with "placement" takes that named starting point for its print
// from the Position print dialog, in place of a "turn". An optional x offsets a worn
// piece from the centre line. A hand index places a mitten on the posed hand.
// "grip": true anchors the umbrella by its handle instead of its bounding-box centre.
// "scenery" lists cut card pinned behind them: { kind, x, y }, in pinning order.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const [name, mode] = process.argv.slice(2), base = process.env.BASE_URL || 'http://127.0.0.1:5199';
const folder = path.join(__dirname, '..', 'src', 'scenes'), recipe = JSON.parse(fs.readFileSync(path.join(folder, `${name}.recipe.json`), 'utf8'));
const target = path.join(folder, `${name}.board.json`), key = 'paper-couture.pinboard.v1';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })).newPage(), errors = [];
  page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(String(e)));
  try {
    for (const piece of recipe.pieces) {
      await page.goto(`${base}/?${piece.fold}&paper=${piece.paper}${piece.placement ? '' : `&turn=${piece.turn}`}&step=99&view=display`);
      await page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving && paperCouture.view.t === paperCouture.view.target && !paperCouture.displayCam.glide);
      assert(await page.evaluate(() => paperCouture.controller.finished), `${piece.name} is folded`);
      if (piece.placement) {
        // The paper's own suggested starting point for this design, chosen as a person would choose it.
        await page.getByRole('button', { name: /Position\s+print/ }).click();
        const tile = page.locator('.print-start[data-kind="suggested"]').filter({ hasText: piece.placement });
        assert.equal(await tile.count(), 1, `${piece.name}: the paper suggests “${piece.placement}” for this design`);
        await tile.click(); await page.getByRole('button', { name: 'Done', exact: true }).click();
        await page.waitForFunction(() => !paperCouture.controller.moving);
      }
      await page.getByRole('button', { name: 'Pinboard', exact: true }).click();
      await page.getByLabel('Starting square size', { exact: true }).selectOption(String(piece.square));
      await page.getByRole('button', { name: 'Pin current piece', exact: true }).click();
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: /^View board/ }).click();
    const report = await page.evaluate(recipe => {
      const b = paperCouture.pinboard, sides = Object.keys(recipe.dolls), margin = .08;
      const box = item => b.selection.box.clone().setFromObject(b.groups.get(item.id), true);
      const middle = item => { const x = box(item); return { x: (x.min.x + x.max.x) / 2, y: (x.min.y + x.max.y) / 2 }; };
      b.state.format = recipe.board.format;
      b.state.appearance = { surface: recipe.board.surface, pins: recipe.board.pins, guide: sides.length === 1 ? 'one' : 'two', lighting: recipe.board.lighting, guideInPhoto: true, guideStyle: 'paper',
        guideTransforms: Object.fromEntries(sides.map(s => [s, { x: recipe.dolls[s].x, y: recipe.dolls[s].y, scale: 1 }])),
        figures: Object.fromEntries(sides.map(s => [s, { hair: recipe.dolls[s].hair, head: recipe.dolls[s].head, left: recipe.dolls[s].left, right: recipe.dolls[s].right }])),
        ...(recipe.scenery?.length ? { scenery: recipe.scenery.map((piece, index) => ({ id: `${recipe.id}:scenery-${index + 1}`, kind: piece.kind, x: piece.x, y: piece.y })) } : {}) };
      b.state.selected = null; b.reconcile(); b.syncDecor();
      const stood = Object.fromEntries(sides.map(s => [s, { ...b.decor.guideInfo(s).pose }]));
      const hands = sides.length === 2 ? { left: b.decor.guideHands('left')[1], right: b.decor.guideHands('right')[0] } : {};
      function target(piece) {
        if (piece.between) return { x: (hands[piece.between[0]].x + hands[piece.between[1]].x) / 2, y: (hands[piece.between[0]].y + hands[piece.between[1]].y) / 2 };
        const anchor = piece.hand === undefined ? recipe.dolls[piece.on] : b.decor.guideHands(piece.on)[piece.hand];
        return { x: piece.laid?.x ?? anchor.x + (piece.x ?? 0), y: piece.laid?.y ?? anchor.y + (piece.y ?? 0) };
      }
      function anchorPoint(piece, item) {
        if (!piece.grip) return middle(item);
        const part = [...item.snapshot.parts].reverse().find(part => part.kind === 'mesh' && item.snapshot.materials[part.material].paper?.id === 'slate-grain');
        if (!part) throw new Error('Missing umbrella handle');
        const m = part.matrix, gx = m[12] - .4 * m[4], gy = m[13] - .4 * m[5];
        const a = -item.tilt * Math.PI / 180;
        return { x: item.x + gx * Math.cos(a) - gy * Math.sin(a),
          y: item.y + gx * Math.sin(a) + gy * Math.cos(a) };
      }
      recipe.pieces.forEach((piece, index) => {
        const item = b.state.items[index];
        item.tilt = piece.tilt ?? 0; b.position();
        const at = anchorPoint(piece, item), to = target(piece);
        item.x += to.x - at.x; item.y += to.y - at.y; b.position();
      });
      b.persist(); b.render();
      const names = Object.fromEntries(b.state.items.map((item, index) => [item.id, recipe.pieces[index].name]));
      const { width, height } = b.layout;
      return { stood, hands, saveWarning: b.saveWarning,
        scenery: (b.state.appearance.scenery ?? []).map(piece => { const at = b.decor.sceneryInfo(piece.id); return { kind: piece.kind, x: at.x, y: at.y }; }),
        carries: Object.fromEntries(sides.map(s => [s, b.dollCarry(s).items.map(i => names[i.id] + (i.held ? ' (held)' : ''))])),
        onBoard: b.state.items.every(item => { const x = box(item); return x.min.x >= -width / 2 + margin - 1e-6 && x.max.x <= width / 2 - margin + 1e-6 && x.min.y >= -height / 2 + margin - 1e-6 && x.max.y <= height / 2 - margin + 1e-6; }),
        offCentre: Object.fromEntries(recipe.pieces.filter(p => p.on).map(p => [p.name, Math.hypot(anchorPoint(p, b.state.items[recipe.pieces.indexOf(p)]).x - target(p).x, anchorPoint(p, b.state.items[recipe.pieces.indexOf(p)]).y - target(p).y)])) };
    }, recipe);
    // The scene must open as its recipe describes it.
    assert.equal(report.saveWarning, '', 'The board saved like any other');
    const sides = Object.keys(recipe.dolls);
    for (const side of sides) assert.deepEqual(report.stood[side], { x: recipe.dolls[side].x, y: recipe.dolls[side].y, scale: 1 }, `The ${side} doll stands where the recipe puts her`);
    assert(report.onBoard, 'Every piece is on the board');
    assert.deepEqual(report.scenery, (recipe.scenery ?? []).map(({ kind, x, y }) => ({ kind, x, y })), 'Scenery stands where the recipe pins it, without being pushed in from an edge');
    for (const [piece, off] of Object.entries(report.offCentre)) assert(Math.abs(off) < 1e-6, `${piece} has its centre or grip where the recipe puts it (${off})`);
    for (const side of sides) {
      // A piece laid out beside her is not on her, so she must not take it when she is picked up.
      const wears = recipe.pieces.filter(p => p.on === side && p.hand === undefined && !p.laid).map(p => p.name), holds = recipe.pieces.filter(p => p.between?.includes(side) || (p.on === side && p.hand !== undefined && !p.laid)).map(p => `${p.name} (held)`);
      assert.deepEqual([...report.carries[side]].sort(), [...wears, ...holds].sort(), `The ${side} doll wears and holds what the recipe gives her`);
    }
    assert.deepEqual(errors, []);
    // Before the file is written: a dev server reloads the page when a file under src changes.
    if (process.env.CAPTURE) await page.locator('.pinboard-canvas').screenshot({ path: process.env.CAPTURE });
    const board = JSON.parse(await page.evaluate(k => localStorage.getItem(k), key));
    board.items.forEach((item, index) => { item.id = `${recipe.id}:${recipe.pieces[index].name}`; });
    const text = JSON.stringify(board);
    if (mode === '--check') {
      assert.equal(fs.readFileSync(target, 'utf8'), text, `${path.basename(target)} is not what its recipe builds. Run build-scene without --check and review the change.`);
      console.log(`${recipe.title}: the shipped board is exactly what its recipe builds.`);
    } else {
      fs.writeFileSync(target, text);
      console.log(`${recipe.title}: wrote ${path.relative(process.cwd(), target)} (${(text.length / 1024).toFixed(0)} kB).`);
    }
    console.log(JSON.stringify({ carries: report.carries, hands: report.hands }));
  } catch (error) { console.error(String(error && error.stack || error).slice(0, 1500)); process.exitCode = 1; }
  finally { await browser.close(); }
})();
