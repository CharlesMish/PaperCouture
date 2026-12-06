// Fresh contexts only. No personal profiles or existing saves.
// First Tracks in snow: the same doll, clothes and board with scenery behind her,
// and with a low drift in front as well. Every garment and accessory must stay
// reachable wherever it shows, as she opens and after she has put her other
// mitten on and walked to the tree. Works against the dev server or a production
// preview: BASE_URL=http://127.0.0.1:5199
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.tracks-snow-qa';
fs.mkdirSync(out, { recursive: true });
const recipe = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', `${id}.recipe.json`), 'utf8'));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const result = { base, checks: [], errors: [], physicalDeviceTested: false }, note = text => { console.log(text); result.checks.push(text); };
  const clothes = {};
  try {
    for (const id of ['first-tracks-behind', 'first-tracks-in-front']) {
      const r = recipe(id), withDrift = r.scenery.some(piece => piece.kind === 'drift');
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage(); page.setDefaultTimeout(60000); page.on('pageerror', e => result.errors.push(String(e)));
      const canvas = page.locator('.pinboard-canvas'), status = () => page.locator('.board-tools [role=status]').last().innerText();
      const px = async (x, y) => { const b = await canvas.boundingBox(), l = await page.evaluate(() => paperCouture.pinboard.layout); return { x: b.x + (x / l.width + .5) * b.width, y: b.y + (.5 - y / l.height) * b.height }; };
      const drag = async (from, to) => { const a = await px(from.x, from.y), z = await px(to.x, to.y); await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + z.x) / 2, (a.y + z.y) / 2, { steps: 4 }); await page.mouse.move(z.x, z.y, { steps: 4 }); await page.mouse.up(); await page.waitForTimeout(150); };
      // What a press at a board point picks up, by the board's own rule.
      const pickAt = (x, y) => page.evaluate(([x, y]) => { const b = paperCouture.pinboard, t = b.pick(x / b.layout.width * 2, y / b.layout.height * 2);
        return !t ? null : t.kind === 'paper' ? b.state.items.find(i => i.id === t.id).title.split(' · ')[0] : t.kind === 'guide' ? 'doll' : b.state.appearance.scenery.find(s => s.id === t.id).kind; }, [x, y]);
      // For every piece: where its card is, how much of that a press would pick it up from, and how much scenery takes.
      const reach = () => page.evaluate(() => {
        const b = paperCouture.pinboard, d = b.decor, step = .03, outlet = {};
        const kinds = Object.fromEntries(b.state.appearance.scenery.map(s => [s.id, s.kind]));
        for (const item of b.state.items) {
          const name = item.title.split(' · ')[0], g = b.groups.get(item.id), box = b.selection.box.clone().setFromObject(g, true); let card = 0, picked = 0, scenery = 0;
          for (let x = box.min.x + step / 2; x < box.max.x; x += step) for (let y = box.min.y + step / 2; y < box.max.y; y += step) {
            if (!d.hit(x, y, [g])) continue; card++;
            const t = b.pick(x / b.layout.width * 2, y / b.layout.height * 2);
            if (t?.kind === 'paper' && t.id === item.id) picked++; else if (t?.kind === 'scenery') scenery++;
          }
          outlet[name] = { card, picked, scenery };
        }
        let top = -Infinity; for (const g of b.groups.values()) top = Math.max(top, b.selection.box.clone().setFromObject(g).max.z);
        const drifts = b.state.appearance.scenery.filter(s => s.kind === 'drift').map(s => d.sceneryInfo(s.id).object.position.z);
        return { pieces: outlet, paperTop: top, drifts, kinds: Object.values(kinds) };
      });
      const look = () => page.evaluate(() => { const b = paperCouture.pinboard; return { doll: { ...b.decor.guideInfo('one').pose }, hands: b.decor.guideHands('one'), wears: b.dollCarry('one').items.map(c => b.state.items.find(i => i.id === c.id).title.split(' · ')[0] + (c.held ? ' (held)' : '')).sort(),
        items: Object.fromEntries(b.state.items.map(i => [i.title.split(' · ')[0], { x: i.x, y: i.y }])), scenery: b.state.appearance.scenery.map(({ kind, x, y }) => ({ kind, x, y })) }; });
      const reachable = (state, label) => {
        for (const [name, piece] of Object.entries(state.pieces)) {
          assert(piece.picked > 0, `${label}: ${name} can be picked up`);
          assert.equal(piece.scenery, 0, `${label}: no scenery covers ${name}`);
        }
        for (const z of state.drifts) assert(z > state.paperTop + .05, `${label}: the drift stands over every piece`);
      };

      await page.goto(`${base}/index.html?scene=${id}`);
      await page.waitForFunction(n => paperCouture.pinboard?.state.items.length === n, r.pieces.length);
      await page.waitForTimeout(400);
      assert.match(await status(), new RegExp(`^${r.title} is open\\.`));
      const opened = await page.evaluate(() => structuredClone(paperCouture.pinboard.state));
      clothes[id] = JSON.stringify({ items: opened.items.map(({ snapshot, x, y, tilt, title }) => ({ snapshot, x, y, tilt, title })), doll: opened.appearance.guideTransforms, figures: opened.appearance.figures, format: opened.format, surface: opened.appearance.surface });
      assert.deepEqual(opened.appearance.scenery.map(({ kind, x, y }) => ({ kind, x, y })), r.scenery);
      const described = await page.locator(`#${await canvas.getAttribute('aria-describedby')}`).textContent();
      assert.equal(described, withDrift ? 'Pinned behind the dolls: Young tree. Bare tree. Snowfield with bootprints. In front of them: Snowdrift, in front.' : 'Pinned behind the dolls: Young tree. Bare tree. Snowfield with bootprints.');
      let s = await look();
      assert.deepEqual(s.wears, ['Ankle boot, toe left', 'Ankle boot, toe right', 'Cross-wrap top', 'Left mitten (held)', 'Pleated skirt', 'Swing coat']);
      const opening = await reach(); reachable(opening, `${r.title}, opening`);
      await canvas.screenshot({ path: path.join(out, `${id}-1-opening.png`) });

      if (withDrift) {
        // The drift is picked up wherever it shows, and only there: a boot just above its crest is still the boot.
        const drift = r.scenery.find(piece => piece.kind === 'drift');
        assert.equal(await pickAt(drift.x - .82, drift.y - .08), 'drift');
        const boot = s.items['Ankle boot, toe right'];
        assert.equal(await pickAt(boot.x, boot.y - .2), 'Ankle boot, toe right');
        await drag({ x: drift.x, y: drift.y - .15 }, { x: drift.x - .4, y: drift.y - .15 });
        let moved = (await look()).scenery.find(piece => piece.kind === 'drift');
        assert(Math.abs(moved.x - (drift.x - .4)) < .02 && Math.abs(moved.y - drift.y) < .02, 'Dragging the drift moves the drift');
        assert.deepEqual((await look()).items, s.items, 'and nothing under it');
        await page.getByRole('button', { name: 'Undo', exact: true }).click();
        assert.deepEqual((await look()).scenery, r.scenery);
        note(`${r.title}: the drift stands ${(opening.drifts[0] - opening.paperTop).toFixed(3)} over the highest paper, is picked up where it shows and moves alone; the boot just above it is still the boot.`);
      }

      // Slide the spare mitten onto her bare hand, then pick her up by the head and walk her to the tree.
      const mitten = s.items['Right mitten'], hand = s.hands[1];
      await drag(mitten, { x: hand.x, y: hand.y });
      s = await look(); assert(s.wears.includes('Right mitten (held)'), 'The spare mitten is in her hand');
      const head = { x: s.doll.x, y: s.doll.y + 1.36 }; assert.equal(await pickAt(head.x, head.y), 'doll');
      await drag(head, { x: head.x + 1.45, y: head.y });
      const walked = await look();
      assert(Math.abs(walked.doll.x - s.doll.x - 1.45) < .03, `She walked ${walked.doll.x - s.doll.x}`);
      for (const [name, at] of Object.entries(walked.items)) assert(Math.abs(at.x - s.items[name].x - (walked.doll.x - s.doll.x)) < 1e-9, `${name} came with her`);
      assert.deepEqual(walked.scenery, r.scenery, 'No scenery came with her');
      assert.match(await status(), /^She moved with the 5 pieces she is wearing and the 2 pieces in her hands\./);
      const after = await reach(); reachable(after, `${r.title}, after the walk`);
      await canvas.screenshot({ path: path.join(out, `${id}-2-walked.png`) });
      note(`${r.title}: every piece is pickable wherever it shows as she opens and after she put her mitten on and walked 1.45 to the tree; no scenery covers any of it.`);

      if (withDrift) {
        // Set her down lower, in the drift: it covers a boot toe, and the rest of the boot can still be taken.
        const from = { x: walked.doll.x, y: walked.doll.y + 1.36 };
        await drag(from, { x: from.x, y: from.y - .3 });
        const lower = await reach(), boot = lower.pieces['Ankle boot, toe right'];
        assert(boot.scenery > 0 && boot.picked / boot.card > .6, `Set lower, the drift covers part of a boot and leaves the rest (${boot.picked}/${boot.card})`);
        for (const z of lower.drifts) assert(z > lower.paperTop + .05);
        await canvas.screenshot({ path: path.join(out, `${id}-3-lower.png`) });
        note(`${r.title}: set .3 lower, the drift covers ${Math.round(100 * boot.scenery / boot.card)}% of a boot; ${Math.round(100 * boot.picked / boot.card)}% of it still picks it up.`);
      }
      await context.close();
    }
    assert.equal(clothes['first-tracks-behind'], clothes['first-tracks-in-front'], 'Both trials have the same doll, clothes and board');
    note('Both trials have the same doll, clothes, pose and board; only the scenery differs.');
    assert.deepEqual(result.errors, []);
  } finally {
    fs.writeFileSync(path.join(out, 'tracks-snow-results.json'), JSON.stringify(result, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
