// Open a new temporary browser profile, dress the plum doll, and refold her actual skirt.
// BASE_URL points at a running dev server or production preview.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function check(page) {
  const button = (scope, name) => scope.getByRole('button', { name, exact: true });
  const board = () => page.evaluate(() => structuredClone(paperCouture.pinboard.state));
  const scene = page.locator('.pinboard-dialog');
  const openBoard = () => page.getByRole('button', {name: /^View board/}).click();
  const settle = () => page.waitForFunction(() => window.paperCouture && !paperCouture.controller.moving);
  const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
  const hostState = () => page.evaluate(() => ({
    design: paperCouture.garmentId, paper: paperCouture.paperId,
    step: paperCouture.controller.step, position: paperCouture.printPosition,
  }));
  function refoldControls(design) {
    const title = `Refold this ${design}`;
    const selector = `iframe[title="${title}"]`;
    const table = page.frameLocator(selector);
    const tableState = () => table.locator('body').evaluate(() => ({
      garment: paperCouture.garmentId, paper: paperCouture.paperId,
      turns: paperCouture.quarterTurns, position: paperCouture.printPosition,
      step: paperCouture.controller.step, total: paperCouture.timeline.ops.length,
    }));
    const openTable = async () => {
      await button(scene, title).click();
      await table.getByLabel('Folding steps').waitFor({state:'visible'});
      assert(await table.locator('.studio-controls').isHidden(), 'Refolding stays on this garment');
    };
    const fold = async () => {
      const step = await tableState();
      const next = table.getByLabel('Folding steps').locator('.btn-primary');
      await next.click();
      if (await table.locator('body').evaluate(() => paperCouture.controller.moving)) await next.click();
      const frame = await (await page.locator(selector).elementHandle()).contentFrame();
      await frame.waitForFunction(prev => !paperCouture.controller.moving && paperCouture.controller.step > prev, step.step);
    };
    const finish = async () => {
      const start = await tableState();
      for (let i = start.step; i < start.total; i++) await fold();
      await button(table, `Put ${design} back`).click();
      await page.locator(selector).waitFor({state:'detached'});
    };
    const asDrawn = async () => {
      await button(table, 'Position print').click();
      await button(table, 'As drawn').click();
      await button(table, 'Done').click();
    };
    return {openTable, fold, finish, tableState, asDrawn};
  }
  const {openTable, fold, finish, tableState, asDrawn} = refoldControls('skirt');

  await page.goto(base + '/?design=jacket&paper=ink-reverse&step=2');
  await settle();
  const host = await hostState();
  await openBoard();
  await button(scene, 'Open The First Plum Blossom').click();
  await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 3);

  // Put the spare capelet on before the refold. The board reads below are observations;
  // all changes are made with pointer input and ordinary workshop controls.
  const grips = await page.evaluate(() => {
    const b = paperCouture.pinboard, cape = b.state.items.find(i => i.title.startsWith('Open-front capelet'));
    const box = b.selection.box.clone().setFromObject(b.groups.get(cape.id), true);
    const rect = b.canvas.getBoundingClientRect(), cy = (box.min.y + box.max.y) / 2;
    const px = x => rect.left + rect.width * (.5 + x / b.layout.width);
    return { x: px((box.min.x + box.max.x)/2), y: rect.top + rect.height*(.5 - cy/b.layout.height),
      end: px(b.decor.guideInfo('one').pose.x) };
  });
  await page.mouse.move(grips.x, grips.y);
  await page.mouse.down();
  await page.mouse.move(grips.end, grips.y, {steps:8});
  await page.mouse.up();
  assert.equal(await page.evaluate(() => paperCouture.pinboard.dollCarry('one').items.length), 3);

  const skirt = (await board()).items.find(i => i.title.startsWith('Wrap skirt'));
  await page.getByLabel('Selected board piece').selectOption(skirt.id);
  const before = await board(), material = skirt.snapshot.materials.find(m => m.paper?.side === 'front').paper;
  const expectStart = async () => {
    const s = await tableState();
    assert.equal(s.garment, 'skirt'); assert.equal(s.paper, material.id);
    assert.deepEqual(s.position, material.position); assert.equal(s.turns, material.turns); assert.equal(s.step, 0);
  };
  await openTable();
  await expectStart();
  await fold();
  await button(page, 'Cancel refold').click();
  assert.deepEqual(await board(), before, 'Cancelling a partially folded skirt preserves the dressed doll');
  assert.deepEqual(await hostState(), host, 'The ongoing workshop survives cancellation');

  await openTable();
  await expectStart();
  await asDrawn();
  assert.deepEqual((await tableState()).position, {x:0,y:0});
  assert.equal((await tableState()).turns, 0);
  await finish();
  const after = await board();
  const updated = after.items.find(i => i.id === skirt.id);
  assert.deepEqual(after.items.map(i => i.id), before.items.map(i => i.id), 'Tucked layer order and IDs survive the swap');
  assert.deepEqual(after.appearance, before.appearance, 'The doll and twig hold their positions');
  assert.deepEqual(after.items.filter(i => i.id !== skirt.id), before.items.filter(i => i.id !== skirt.id));
  for (const key of ['x','y','tilt','pin','paperSize']) assert.deepEqual(updated[key], skirt[key], key);
  const front = updated.snapshot.materials.find(m => m.paper?.side === 'front').paper;
  assert.deepEqual(front, {...material, turns:0, position:{x:0,y:0}});
  const drawn = await page.evaluate(id => {
    const b = paperCouture.pinboard, rendered = b.groups.get(id).children.map(x => x.material?.map?.userData.paperRecipe);
    return rendered.find(r => r?.side === 'front');
  }, skirt.id);
  assert.deepEqual(drawn, front, 'The newly captured print is visible on the current board');
  assert.deepEqual(await hostState(), host, 'The ongoing workshop survives a successful replacement');

  if (process.env.CAPTURE_DIR) {
    fs.mkdirSync(process.env.CAPTURE_DIR, {recursive:true});
    await scene.getByText('Finish & photograph', {exact:true}).click();
    await button(scene, 'Photograph').click();
    const [photo] = await Promise.all([page.waitForEvent('download'), button(scene, 'Save photograph').click()]);
    await photo.saveAs(path.join(process.env.CAPTURE_DIR, 'refolded-skirt.png'));
    await button(scene, 'Back to arranging').click();
  }

  await openTable();
  const next = await tableState();
  assert.deepEqual(next.position, front.position); assert.equal(next.turns, front.turns);
  await button(page, 'Cancel refold').click();
  await button(scene, 'Undo').click();
  assert.deepEqual(await board(), before, 'One Undo restores the original skirt');
  console.log('Plum skirt: cancellation, altered print, three-piece carrying, replacement in place, subsequent refold, retained workshop, and one Undo passed.');

  await page.getByText('Open a scene', {exact:true}).click();
  await button(scene, 'Open At the Print Fair').click();
  await button(scene, 'Replace current board').click();
  await page.waitForFunction(() => paperCouture.pinboard.state.items.some(i => i.title.startsWith('Bib apron')));
  const apron = (await board()).items.find(i => i.title.startsWith('Bib apron'));
  await page.getByLabel('Selected board piece').selectOption(apron.id);
  const controls = refoldControls('apron');
  const previous = await board();
  await controls.openTable();
  const apronStart = await controls.tableState();
  assert.equal(apronStart.garment, 'apron');
  assert.equal(apronStart.turns, 2);
  await controls.asDrawn();
  await controls.finish();
  const fair = await board();
  const placed = fair.items.find(i => i.id === apron.id);
  assert.equal(placed.snapshot.materials.find(m => m.paper?.side === 'front').paper.turns, 0);
  assert.deepEqual(placed.paperSize, apron.paperSize);
  assert.equal(placed.x, apron.x); assert.equal(placed.y, apron.y);
  assert.deepEqual(fair.items.filter(i => i.id !== apron.id), previous.items.filter(i => i.id !== apron.id));
  assert.deepEqual(fair.appearance, previous.appearance);
  await page.reload();
  await settle();
  await openBoard();
  assert.deepEqual(await board(), JSON.parse(JSON.stringify(fair)), 'Reload keeps the changed fold and its print');
  console.log('Print Fair: apron refold at its original size, surroundings unchanged, and saved state reopened.');

  // Older saves have random IDs and frozen pieces without pattern metadata.
  const legacy = structuredClone(before);
  for (const item of legacy.items) delete item.refold;
  await page.evaluate(saved => localStorage.setItem('paper-couture.pinboard.v1', JSON.stringify(saved)), legacy);
  await page.reload();
  await settle();
  await openBoard();
  await page.getByLabel('Selected board piece').selectOption(skirt.id);
  await openTable();
  await expectStart();
  await button(page, 'Cancel refold').click();
  console.log('Earlier Plum Blossom board with no pattern metadata reopens its original skirt at the folding table.');

}

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}, reducedMotion:'reduce'});
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', err => errors.push(String(err)));
    await check(page);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
