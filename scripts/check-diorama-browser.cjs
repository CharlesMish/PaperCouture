// Fresh contexts only. No personal profiles or existing saves.
// The diorama studies, played at an iPad size with touch and Pencil input. Each
// study is a pair with the same dolls and clothes: a spare setting, and the same
// setting with one piece in front. For each, this check:
//  - maps what a press picks up everywhere on the board, and measures how large
//    a spot each garment, accessory, doll's head and scenery piece offers a finger,
//  - drags with a finger (touch) and a Pencil (pen): clothing off and back with
//    Undo, a doll by her head, scenery by where it shows, a front piece and Undo,
//  - compares where a front piece is drawn with where it picks,
//  - reloads and finds the arrangement as it was, and saves photographs,
//  - plays the study's own action and photographs it before, during and after.
// Works against the dev server or a production preview: BASE_URL=http://127.0.0.1:5199
// STUDY=rain|market|plum runs one study.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = (process.env.BASE_URL || 'http://127.0.0.1:5199').replace(/\/$/, ''), out = process.env.CAPTURE_DIR || '.diorama-qa';
const recipe = id => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', `${id}.recipe.json`), 'utf8'));
// An 11-inch iPad held landscape. A CSS pixel here is an iPad point.
const IPAD = { viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce', acceptDownloads: true,
  userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' };
const PORTRAIT = { ...IPAD, viewport: { width: 834, height: 1194 } };
// Finger guidance: Apple's 44 pt for a comfortable target, about 28 pt for a fingertip's contact.
const FINGER = 44, FINGERTIP = 28, SLIP = 8;
const STEP = .03;

const STUDIES = {
  tracks: { pair: ['first-tracks-behind', 'first-tracks-in-front'], play: playTracks, remove: ['Ankle boot, toe left', -1.0, -0.2] },
  rain: { pair: ['rain-shelter', 'rain-shelter-planter'], play: playRain, remove: ['Camp-collar shirt', -1.3, 0] },
  market: { pair: ['market-corner', 'market-corner-lemons'], play: playMarket, remove: ['Camp-collar shirt', -1.38, 1.7] },
  plum: { pair: ['plum-garden', 'plum-garden-edge'], play: playPlum, remove: ['Cross-wrap top', -1.3, 0] },
};

/** Chamfer distance inside a mask (cells), so the largest spot that fits can be found. */
function inscribed(mask, cols, rows) {
  const big = 1e9, dist = new Float64Array(cols * rows);
  for (let i = 0; i < dist.length; i++) dist[i] = mask[i] ? big : 0;
  const at = (c, r) => c < 0 || r < 0 || c >= cols || r >= rows ? 0 : dist[r * cols + c];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * cols + c; if (!dist[i]) continue; dist[i] = Math.min(dist[i], at(c - 1, r) + 1, at(c, r - 1) + 1, at(c - 1, r - 1) + Math.SQRT2, at(c + 1, r - 1) + Math.SQRT2); }
  for (let r = rows - 1; r >= 0; r--) for (let c = cols - 1; c >= 0; c--) { const i = r * cols + c; if (!dist[i]) continue; dist[i] = Math.min(dist[i], at(c + 1, r) + 1, at(c, r + 1) + 1, at(c + 1, r + 1) + Math.SQRT2, at(c - 1, r + 1) + Math.SQRT2); }
  let best = -1, bestAt = -1; for (let i = 0; i < dist.length; i++) if (dist[i] > best) { best = dist[i]; bestAt = i; }
  return { radius: best, at: bestAt };
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const result = { base, device: 'iPad 11-inch, landscape 1194×834 (portrait 834×1194 sizes computed from its board scale)', input: 'Chromium touch and pen emulation', physicalDeviceTested: false, studies: {}, errors: [] };
  const note = (study, text) => { console.log(`${study}: ${text}`); (result.studies[study].checks ??= []).push(text); };
  // How many points one board unit is when held upright: the board is narrower there.
  let portraitPerUnit;
  { const context = await browser.newContext(PORTRAIT), page = await context.newPage();
    // Any study in this build will do: the board is the same size in all of them.
    const probe = Object.values(STUDIES).flatMap(s => s.pair).find(id => fs.existsSync(path.join(__dirname, '..', 'src', 'scenes', `${id}.recipe.json`))) ?? 'first-tracks';
    await page.goto(`${base}/index.html?scene=${probe}`); await page.waitForFunction(n => paperCouture.pinboard?.state.items.length === n, recipe(probe).pieces.length);
    portraitPerUnit = await page.evaluate(() => paperCouture.pinboard.canvas.getBoundingClientRect().width / paperCouture.pinboard.layout.width); await context.close(); }
  try {
    for (const [study, plan] of Object.entries(STUDIES)) {
      if (process.env.STUDY && process.env.STUDY !== study) continue;
      // A study is added with its own scenes; until then there is nothing to play.
      if (!plan.pair.every(id => fs.existsSync(path.join(__dirname, '..', 'src', 'scenes', `${id}.recipe.json`)))) { console.log(`${study}: not in this build`); continue; }
      result.studies[study] = { compositions: {} };
      const outfits = {};
      for (const id of plan.pair) {
        const r = recipe(id), dir = path.join(out, study, id); fs.mkdirSync(dir, { recursive: true });
        const context = await browser.newContext(IPAD), page = await context.newPage(), cdp = await context.newCDPSession(page);
        page.setDefaultTimeout(90000); page.on('pageerror', e => result.errors.push(`${id}: ${e}`));
        const record = result.studies[study].compositions[id] = { title: r.title, states: {} };
        const canvas = page.locator('.pinboard-canvas'), status = () => page.locator('.board-tools [role=status]').last().innerText();
        const button = name => page.getByRole('button', { name, exact: true });
        const toScreen = async ({ x, y }) => { const box = await canvas.boundingBox(), l = await page.evaluate(() => paperCouture.pinboard.layout); return { x: box.x + (x / l.width + .5) * box.width, y: box.y + (.5 - y / l.height) * box.height }; };
        const perUnit = () => page.evaluate(() => paperCouture.pinboard.canvas.getBoundingClientRect().width / paperCouture.pinboard.layout.width);
        /** A finger: one touch, moved in steps and lifted. */
        const touch = async (from, to, steps = 14) => {
          const a = await toScreen(from), z = await toScreen(to), point = p => [{ x: p.x, y: p.y, radiusX: 11, radiusY: 11, force: 1, id: 1 }];
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: point(a) });
          for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: point({ x: a.x + (z.x - a.x) * i / steps, y: a.y + (z.y - a.y) * i / steps }) }); await page.waitForTimeout(16); }
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(200);
        };
        /** A Pencil: a pen pointer pressed, moved and lifted. */
        const pencil = async (from, to, steps = 12) => {
          const a = await toScreen(from), z = await toScreen(to), send = (type, p, buttons) => cdp.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons, clickCount: 1, pointerType: 'pen', force: .5 });
          await send('mouseMoved', a, 0); await send('mousePressed', a, 1);
          for (let i = 1; i <= steps; i++) { await send('mouseMoved', { x: a.x + (z.x - a.x) * i / steps, y: a.y + (z.y - a.y) * i / steps }, 1); await page.waitForTimeout(16); }
          await send('mouseReleased', z, 0); await page.waitForTimeout(200);
        };
        const look = () => page.evaluate(() => { const b = paperCouture.pinboard, d = b.decor, name = id => b.state.items.find(i => i.id === id).title.split(' · ')[0];
          const dolls = ['one', 'left', 'right'].filter(id => d.guideInfo(id));
          return { items: Object.fromEntries(b.state.items.map(i => [i.title.split(' · ')[0], { x: i.x, y: i.y }])), dolls: Object.fromEntries(dolls.map(id => [id, { ...d.guideInfo(id).pose }])),
            carries: Object.fromEntries(dolls.map(id => [id, b.dollCarry(id).items.map(c => name(c.id) + (c.held ? ' (held)' : '')).sort()])),
            hands: Object.fromEntries(dolls.map(id => [id, d.guideHands(id)])), scenery: b.state.appearance.scenery.map(({ id, kind, x, y }) => ({ id, kind, x, y })),
            chosen: b.sceneryChosen, selected: b.state.selected,
            front: b.state.appearance.scenery.filter(s => d.sceneryInfo(s.id).object.position.z > -.135).map(s => s.id),
            paperTop: Math.max(...[...b.groups.values()].map(g => b.selection.box.clone().setFromObject(g).max.z)),
            frontZ: b.state.appearance.scenery.filter(s => d.sceneryInfo(s.id).object.position.z > -.135).map(s => d.sceneryInfo(s.id).object.position.z) }; });
        const stateOf = () => page.evaluate(() => JSON.stringify({ items: paperCouture.pinboard.state.items.map(({ id, x, y, tilt, snapshot }) => ({ id, x, y, tilt, snapshot: snapshot.length })), appearance: paperCouture.pinboard.state.appearance }));
        /** What a press picks everywhere, every STEP board units, and the largest spot each thing offers. */
        const survey = async name => {
          const map = await page.evaluate(step => {
            const b = paperCouture.pinboard, d = b.decor, { width, height } = b.layout;
            const items = b.state.items.map(i => i.title.split(' · ')[0]), ids = b.state.items.map(i => i.id), scenery = b.state.appearance.scenery;
            const dolls = ['one', 'left', 'right'].filter(id => d.guideInfo(id)), cols = Math.floor(width / step), rows = Math.floor(height / step), labels = new Array(cols * rows);
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
              const x = -width / 2 + (c + .5) * step, y = height / 2 - (r + .5) * step, t = b.pick(x / width * 2, y / height * 2);
              labels[r * cols + c] = !t ? -1 : t.kind === 'paper' ? ids.indexOf(t.id) : t.kind === 'guide' ? 100 + dolls.indexOf(t.id) : 200 + scenery.findIndex(s => s.id === t.id);
            }
            const heads = dolls.map(id => { const g = d.guideInfo(id), s = g.baseScale * g.pose.scale; return { x: g.pose.x, y: g.pose.y + 1.36 * s, r: .34 * s }; });
            return { cols, rows, width, height, labels, items, dolls, heads, scenery: scenery.map(s => s.kind) };
          }, STEP);
          const { cols, rows, width, height, labels } = map, landscape = await perUnit(), targets = [];
          map.items.forEach((n, k) => targets.push({ name: n, code: k }));
          map.dolls.forEach((n, k) => targets.push({ name: `head (${n})`, code: 100 + k, head: map.heads[k] }));
          map.scenery.forEach((n, k) => targets.push({ name: n, code: 200 + k }));
          const spots = {};
          for (const t of targets) {
            const mask = labels.map((label, i) => { if (label !== t.code) return false; if (!t.head) return true; const x = -width / 2 + (i % cols + .5) * STEP, y = height / 2 - (Math.floor(i / cols) + .5) * STEP; return Math.hypot(x - t.head.x, y - t.head.y) < t.head.r; });
            const { radius, at } = inscribed(mask, cols, rows), units = Math.max(0, radius - .5) * 2 * STEP;
            const bx = -width / 2 + (at % cols + .5) * STEP, by = height / 2 - (Math.floor(at / cols) + .5) * STEP;
            // A finger that lands SLIP points off the middle of that spot, in any of 16 directions.
            let kept = 0; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = bx + Math.cos(a) * SLIP / landscape, y = by + Math.sin(a) * SLIP / landscape;
              const c = Math.floor((x + width / 2) / STEP), r = Math.floor((height / 2 - y) / STEP); if (labels[r * cols + c] === t.code) kept++; }
            const pt = units * landscape, upright = units * portraitPerUnit;
            spots[t.name] = { area: +(mask.filter(Boolean).length * STEP * STEP).toFixed(3), spot: { landscape: Math.round(pt), portrait: Math.round(upright) }, slipKept: kept / 16, at: { x: bx, y: by },
              finger: pt >= FINGER ? 'comfortable' : pt >= FINGERTIP ? 'with care' : 'Pencil' };
          }
          record.states[name] = spots; return { spots, map };
        };
        /** Where a front piece is drawn and where it picks: paint it one flat colour and compare, pixel by pixel. */
        const frontAgrees = () => page.evaluate(() => {
          const b = paperCouture.pinboard, d = b.decor, { width, height } = b.layout, canvas = b.canvas, reports = [];
          for (const s of b.state.appearance.scenery) {
            const slot = d.sceneryInfo(s.id); if (slot.object.position.z <= -.135) continue;
            const saved = []; slot.object.traverse(m => { if (m.isMesh) { saved.push([m, m.material]); m.material = m.material.clone(); m.material.map = null; m.material.color.setRGB(1, 0, 1); m.material.emissive?.setRGB(1, 0, 1); } });
            b.render();
            const copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = canvas.height; const g = copy.getContext('2d'); g.drawImage(canvas, 0, 0);
            const px = g.getImageData(0, 0, copy.width, copy.height).data;
            for (const [m, material] of saved) { m.material.dispose(); m.material = material; }
            b.render();
            let both = 0, drawnOnly = 0, pickedOnly = 0; const step = .02, box = b.selection.box.clone().setFromObject(slot.object, true).expandByScalar(.12);
            for (let y = box.min.y; y < box.max.y; y += step) for (let x = box.min.x; x < box.max.x; x += step) {
              const cx = Math.floor((x / width + .5) * copy.width), cy = Math.floor((.5 - y / height) * copy.height), i = (cy * copy.width + cx) * 4;
              // Its brass pin is pushed through it: a touch on the pin is a touch on the piece.
              if (slot.pin && d.hit(x, y, [slot.pin])) continue;
              const drawn = px[i] > 150 && px[i + 1] < 110 && px[i + 2] > 150, t = b.pick(x / width * 2, y / height * 2), picked = t?.kind === 'scenery' && t.id === s.id;
              // An edge cell may be half one and half the other: count it only if its neighbours agree.
              const edge = [[step, 0], [-step, 0], [0, step], [0, -step]].some(([ox, oy]) => { const u = b.pick((x + ox) / width * 2, (y + oy) / height * 2); return (u?.kind === 'scenery' && u.id === s.id) !== picked; });
              if (drawn && picked) both++; else if (!edge && drawn) drawnOnly++; else if (!edge && picked) pickedOnly++;
            }
            reports.push({ kind: s.kind, both, drawnOnly, pickedOnly });
          }
          return reports;
        });
        const photo = async name => {
          await page.locator('.board-finish').evaluate(e => e.open = true); await button('Photograph').tap();
          const [download] = await Promise.all([page.waitForEvent('download', { timeout: 180000 }), button('Save photograph').tap()]);
          const file = path.join(dir, `${name}.png`); await download.saveAs(file); await button('Back to arranging').tap(); await page.waitForTimeout(300);
          const head = fs.readFileSync(file).subarray(16, 24); return { file, width: head.readUInt32BE(0), height: head.readUInt32BE(4) };
        };
        const frontStill = async label => { const s = await look(); for (const z of s.frontZ) assert(z > s.paperTop + .05, `${label}: front scenery stands over every piece`); };
        const kit = { page, touch, pencil, look, survey, photo, button, status, frontAgrees, frontStill, record, dir, recipe: r, note: text => note(study, `${r.title}: ${text}`) };

        await page.goto(`${base}/index.html?scene=${id}`);
        await page.waitForFunction(n => paperCouture.pinboard?.state.items.length === n, r.pieces.length); await page.waitForTimeout(500);
        assert.match(await status(), new RegExp(`^${r.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} is open\\.`));
        let s = await look();
        outfits[id] = JSON.stringify({ items: await page.evaluate(() => paperCouture.pinboard.state.items.map(({ snapshot, x, y, tilt, title }) => ({ snapshot, x, y, tilt, title }))), dolls: s.dolls });
        assert.deepEqual(s.scenery.map(({ kind, x, y }) => ({ kind, x, y })), r.scenery);
        record.board = { pointsPerUnit: { landscape: +(await perUnit()).toFixed(1), portrait: +portraitPerUnit.toFixed(1) } };

        // 1. As it opens: every piece can be picked, nothing scenic covers clothing, a front piece looks as it picks.
        const opening = await survey('opening');
        for (const [name, spot] of Object.entries(opening.spots)) assert(spot.area > 0, `${name} can be picked up somewhere as it opens`);
        record.frontAgrees = await frontAgrees();
        for (const f of record.frontAgrees) assert(f.drawnOnly + f.pickedOnly <= 3 && f.both > 50, `${f.kind} is picked where it is drawn (${JSON.stringify(f)})`);
        await frontStill('Opening');

        // 2. Scenery is chosen by touching it where it shows; a front piece moves alone and Undo puts it back.
        for (const piece of s.scenery) {
          const spot = opening.spots[piece.kind]; if (!spot?.area) continue;
          await touch(spot.at, spot.at, 1);
          assert.equal((await look()).chosen, piece.id, `Touching the ${piece.kind} chooses it`);
        }
        for (const id of s.front) {
          const piece = s.scenery.find(p => p.id === id), spot = opening.spots[piece.kind], before = await stateOf();
          const dx = piece.x < 0 ? .3 : -.3; await touch(spot.at, { x: spot.at.x + dx, y: spot.at.y + .05 });
          const moved = (await look()).scenery.find(p => p.id === id);
          assert(Math.abs(moved.x - (piece.x + dx)) < .03 && Math.abs(moved.y - (piece.y + .05)) < .03, `A finger moves the ${piece.kind}`);
          assert.deepEqual((await look()).items, s.items, `and nothing under the ${piece.kind}`);
          await button('Undo').tap(); assert.equal(await stateOf(), before, `Undo puts the ${piece.kind} back`);
        }

        // 2b. Every scenery piece, however small, can be chosen and moved with the panel's controls, and Undo puts it back.
        { await page.locator('.board-finish').evaluate(e => e.open = true); await page.locator('.board-scenery').evaluate(e => e.open = true);
          const pick = page.getByLabel('Scenery piece', { exact: true }), heights = [];
          for (const piece of s.scenery) {
            const before = await stateOf(); await pick.selectOption(piece.id); let moved;
            for (const direction of ['Scenery right', 'Scenery left', 'Scenery up', 'Scenery down']) {
              const control = button(direction); await control.scrollIntoViewIfNeeded(); heights.push((await control.boundingBox()).height); await control.tap();
              const now = (await look()).scenery.find(p => p.id === piece.id); if (now.x !== piece.x || now.y !== piece.y) { moved = direction; break; }
            }
            assert(moved, `The ${piece.kind} moves with the scenery arrows`);
            assert.deepEqual((await look()).items, s.items, `and only the ${piece.kind} moves`);
            for (let i = 0; i < 4 && await stateOf() !== before; i++) await button('Undo').tap();
            assert.equal(await stateOf(), before, `Undo puts the ${piece.kind} back`);
          }
          record.controls = { pieces: s.scenery.map(p => p.kind), smallestArrow: Math.min(...heights) };
          assert(record.controls.smallestArrow >= 44, `The scenery arrows are finger-sized (${record.controls.smallestArrow} pt)`);
          await page.locator('.board-scenery').evaluate(e => e.open = false); await page.locator('.board-finish').evaluate(e => e.open = false);
          kit.note(`every scenery piece (${record.controls.pieces.join(', ')}) is chosen in the Scenery panel and moved with its ${record.controls.smallestArrow} pt arrows; Undo puts it back`); }

        // 3. Clothing comes off with a Pencil and goes back with Undo; scenery never goes with it.
        { const [name, dx, dy] = plan.remove, spot = opening.spots[name], before = await stateOf(), wearer = Object.keys(s.carries).find(d => s.carries[d].includes(name));
          assert(spot && spot.area > 0 && wearer, `${name} is worn and can be picked`);
          await pencil(spot.at, { x: spot.at.x + dx, y: spot.at.y + dy });
          const off = await look();
          assert(!Object.values(off.carries).flat().some(n => n.startsWith(name)), `A Pencil lifts the ${name} off and nobody has it`);
          assert.deepEqual(off.scenery, s.scenery);
          await button('Undo').tap(); assert.equal(await stateOf(), before, `Undo dresses her again`);
          kit.note(`a Pencil lifts the ${name} off and Undo dresses her again`); }

        // 4. The study's own play, with photographs, then reload and find it as it was.
        record.photos = await plan.play(kit);
        for (const p of Object.values(record.photos)) assert.deepEqual([p.width, p.height], [2400, 2800]);
        const played = await stateOf();
        await page.reload(); await page.waitForFunction(() => window.paperCouture?.pinboard);
        if (await page.getByRole('button', { name: 'Continue my board' }).isVisible().catch(() => false)) await page.getByRole('button', { name: 'Continue my board' }).tap();
        await page.waitForFunction(() => paperCouture.pinboard.dialog.open && paperCouture.pinboard.state.items.length > 0); await page.waitForTimeout(400);
        assert.equal(await stateOf(), played, 'Reloading finds the arrangement as it was left');
        await frontStill('After reload');
        kit.note('after play, reloading finds the arrangement exactly as it was left');
        fs.writeFileSync(path.join(dir, 'reach.json'), JSON.stringify(record, null, 1));
        await context.close();
      }
      const [a, b] = plan.pair; assert.equal(outfits[a], outfits[b], 'Both compositions have the same dolls and clothes');
      note(study, 'both compositions have the same dolls, clothes and poses; only the scenery differs');
    }
    assert.deepEqual(result.errors, []);
  } finally {
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'diorama-results.json'), JSON.stringify(result, null, 1));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

/** Walk a doll by her head with a finger, in steps the board allows; returns how far she went. */
async function walk(kit, doll, dx, dy = 0) {
  const before = await kit.look(), pose = before.dolls[doll], head = { x: pose.x, y: pose.y + 1.36 * pose.scale };
  await kit.touch(head, { x: head.x + dx, y: head.y + dy }, 20);
  const after = await kit.look(), went = after.dolls[doll].x - pose.x;
  for (const name of before.carries[doll]) { const n = name.replace(' (held)', ''); assert(Math.abs(after.items[n].x - before.items[n].x - went) < 1e-6, `${n} goes with her`); }
  assert.deepEqual(after.scenery, before.scenery, 'No scenery goes with her');
  await kit.frontStill('After a walk');
  return { went, after };
}

/** First Tracks: put the spare mitten on, then walk her to the tree. */
async function playTracks(kit) {
  const photos = {}; photos.opening = await kit.photo('1-opening');
  const s = await kit.look(), spot = kit.record.states.opening['Right mitten'], laid = kit.recipe.pieces.find(p => p.name === 'right-mitten').laid, hand = s.hands.one[1];
  await kit.touch(spot.at, { x: spot.at.x + hand.x - laid.x, y: spot.at.y + hand.y - laid.y }, 20);
  assert((await kit.look()).carries.one.includes('Right mitten (held)'), 'A finger puts the spare mitten in her bare hand');
  const { went } = await walk(kit, 'one', 1.45);
  await kit.survey('walked to the tree'); photos.walked = await kit.photo('2-mitten-on-walked-to-the-tree');
  kit.note(`a finger put the spare mitten in her hand and she walked ${went.toFixed(2)} to the tree`);
  return photos;
}

/** A Little Rain: open the umbrella, walk across the wet pavement to the doorway, close it there. */
async function playRain(kit) {
  const photos = {}, usable = async where => {
    const s = await kit.look(), hands = s.hands.one, toggle = kit.page.getByRole('button', { name: /^(Open|Close) umbrella$/ });
    // The tools scroll on their own; after a photograph they rest further down. Record whether it showed, then bring it into view as a person would.
    const shown = await toggle.boundingBox(), visible = !!shown && shown.y >= 0 && shown.y + shown.height <= 834;
    await toggle.scrollIntoViewIfNeeded(); const box = await toggle.boundingBox();
    assert(box && box.y >= 0 && box.y + box.height <= 834 && box.height >= 44, `${where}: the umbrella control can be brought on screen and is finger-sized`);
    (kit.record.controlShown ??= {})[where] = visible;
    // Her bare hand picks her up. Around her raised hand, the handle is a spot of its own that picks the umbrella.
    const picks = await kit.page.evaluate(([bare, raised]) => { const b = paperCouture.pinboard, { width, height } = b.layout, name = t => !t ? null : t.kind === 'paper' ? b.state.items.find(i => i.id === t.id).title.split(' · ')[0] : t.kind;
      const step = .01, n = 70, mask = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) mask.push(name(b.pick((raised.x - .35 + (c + .5) * step) / width * 2, (raised.y + .35 - (r + .5) * step) / height * 2)) === 'Paper umbrella');
      return { bare: name(b.pick(bare.x / width * 2, bare.y / height * 2)), mask, n, step, perUnit: b.canvas.getBoundingClientRect().width / width }; }, [hands[0], hands[1]]);
    const handle = inscribed(picks.mask, picks.n, picks.n), spot = Math.round(Math.max(0, handle.radius - .5) * 2 * picks.step * picks.perUnit);
    assert.equal(picks.bare, 'guide', `${where}: her bare hand picks her up`);
    assert(s.carries.one.includes('Paper umbrella (held)'), `${where}: the umbrella is still in her hand`);
    // The handle's own size is the umbrella's, not the setting's: it must be the same wherever she stands.
    kit.record.handleSpot ??= spot;
    assert(Math.abs(spot - kit.record.handleSpot) <= 3, `${where}: the handle offers the same ${spot} pt spot at her hand as at the opening (${kit.record.handleSpot})`);
    delete picks.mask; picks.handleSpot = spot;
    kit.record.states[`${where} hands`] = picks;
  };
  photos.opening = await kit.photo('1-opening'); await usable('Opening');
  await kit.button('Open umbrella').tap(); await kit.page.waitForTimeout(400);
  assert.equal((await kit.look()).carries.one.includes('Paper umbrella (held)'), true);
  const { went: first } = await walk(kit, 'one', -.825); await usable('Mid-walk');
  await kit.survey('walking, umbrella open'); photos.walking = await kit.photo('2-walking-umbrella-open');
  const { went: second, after } = await walk(kit, 'one', -.825);
  await kit.button('Close umbrella').tap(); await kit.page.waitForTimeout(400); await usable('At the doorway');
  await kit.survey('at the doorway, closed'); photos.doorway = await kit.photo('3-closed-at-the-doorway');
  const door = after.scenery.find(p => p.kind === 'doorway'), pose = (await kit.look()).dolls.one;
  assert(Math.abs(pose.x - door.x) < .3, `She ends at the doorway (${pose.x.toFixed(2)} vs ${door.x})`);
  kit.note(`opened the umbrella, walked ${(-(first + second)).toFixed(2)} to the doorway and closed it there; her bare hand, the handle and the control stayed usable at each stop`);
  return photos;
}

/** Fish Market Saturday: both friends together, then each in turn walks off with the clutch. */
async function playMarket(kit) {
  const photos = {}; photos.together = await kit.photo('1-together');
  for (const [doll, other, dx, name] of [['right', 'left', .6, '2-fish-shirt-leaves'], ['left', 'right', -.6, '3-plum-dress-leaves']]) {
    const before = await kit.look();
    assert(before.carries[doll].includes('Envelope clutch (held)') && before.carries[other].includes('Envelope clutch (held)'), 'Both hold the clutch before anyone moves');
    const { went, after } = await walk(kit, doll, dx);
    assert(after.carries[doll].includes('Envelope clutch (held)'), `The friend who walks keeps the clutch`);
    assert(!after.carries[other].includes('Envelope clutch (held)'), `It has left the other friend's hand after ${went.toFixed(2)}`);
    await kit.survey(`${doll} friend left with the clutch`); photos[name] = await kit.photo(name);
    // The stall makes sense with her gone: both posts stand on paving.
    const posts = await kit.page.evaluate(() => { const b = paperCouture.pinboard, d = b.decor, stall = b.state.appearance.scenery.find(s => s.kind === 'stall'), obj = d.sceneryInfo(stall.id).object;
      obj.updateMatrixWorld(true); return obj.children.filter(c => c.name === 'post').map(post => { const box = b.selection.box.clone().setFromObject(post, true), x = (box.min.x + box.max.x) / 2, y = box.min.y + .02;
        const under = b.state.appearance.scenery.filter(s => s.kind === 'paving' || s.kind === 'flagstones').some(s => d.hit(x, y, [d.sceneryInfo(s.id).object]) && d.hit(box.min.x + .005, y, [d.sceneryInfo(s.id).object]) && d.hit(box.max.x - .005, y, [d.sceneryInfo(s.id).object]));
        return { x: +x.toFixed(2), foot: +box.min.y.toFixed(2), onPaving: under }; }); });
    for (const post of posts) assert(post.onPaving, `The stall post at ${post.x} stands on paving`);
    kit.note(`the ${doll === 'right' ? 'friend in the fish shirt' : 'friend in the plum dress'} walked ${Math.abs(went).toFixed(2)} and took the clutch from the other's hand; both stall posts stand on paving with her gone`);
    await kit.button('Undo').tap(); await kit.page.waitForTimeout(200);
  }
  return photos;
}

/** The First Plum Blossom: the capelet waits beside her; put it on, then walk her beside the branch. */
async function playPlum(kit) {
  const photos = {}; photos.before = await kit.photo('1-before-dressing');
  const s = await kit.look(), capelet = kit.record.states.opening['Open-front capelet'], wearing = kit.recipe.pieces.find(p => p.name === 'capelet');
  assert(capelet.finger !== 'Pencil', `The capelet's resting place is easy to reach (${capelet.spot.landscape} pt)`);
  // Laid out, its middle is at laid.x at the height she wears it: slide it straight across onto her.
  await kit.touch(capelet.at, { x: capelet.at.x + s.dolls.one.x - wearing.laid.x, y: capelet.at.y }, 20);
  const dressed = await kit.look(); assert(dressed.carries.one.includes('Open-front capelet'), 'A finger puts the capelet on her');
  await kit.survey('capelet on'); photos.capelet = await kit.photo('2-wearing-the-capelet');
  const twig = s.scenery.find(p => p.kind === 'twig'), { went } = await walk(kit, 'one', twig.x + 1.0 - s.dolls.one.x);
  await kit.survey('beside the branch'); photos.branch = await kit.photo('3-beside-the-branch');
  kit.note(`the capelet went on by finger from its resting place, and she walked ${Math.abs(went).toFixed(2)} to stand beside the branch with it`);
  return photos;
}
