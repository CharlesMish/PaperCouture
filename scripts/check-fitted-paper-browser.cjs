// Exercise fitting and refolding sized garments through the public pinboard controls.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const board = page => page.evaluate(() => structuredClone(paperCouture.pinboard.state));
const openBoard = page => page.getByRole('button', { name: /^View board/ }).click();
const sizeInput = page => page.getByLabel('Selected piece paper square in centimetres');
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.00001, `${actual} ≠ ${expected}`);

async function openScene(page, title, prefix) {
  await page.goto(new URL('?studio=1', base).href, {waitUntil:'domcontentloaded'});
  await openBoard(page);
  await button(page, 'Open ' + title).click();
  const options = page.getByLabel('Selected board piece', {exact:true});
  const option = options.locator('option').filter({hasText:prefix});
  await option.waitFor({state:'attached'});
  await options.selectOption(await option.getAttribute('value'));
  const item = (await board(page)).items.find(i => i.title.startsWith(prefix));
  return item;
}

async function bounds(page, id) {
  return page.evaluate(id => {
    const b = paperCouture.pinboard;
    const box = b.selection.box.clone().setFromObject(b.groups.get(id), true);
    return { width: box.max.x - box.min.x, height: box.max.y - box.min.y,
      top: box.max.y, right: box.max.x, boardWidth: b.layout.width };
  }, id);
}

async function resize(page, cm) {
  await sizeInput(page).fill(String(cm));
  await button(page, 'Apply paper size').click();
  await page.waitForFunction(cm => {
    const b = paperCouture.pinboard.state;
    return b.items.find(i => i.id === b.selected)?.paperSize?.sideCm === cm;
  }, cm);
}

function checkRest(before, after, id) {
  assert.deepEqual(after.appearance, before.appearance, 'The doll and scenery stay put');
  assert.deepEqual(after.items.map(i => i.id), before.items.map(i => i.id), 'Items keep their layer order');
  assert.deepEqual(after.items.filter(i => i.id !== id), before.items.filter(i => i.id !== id));
}

async function recital(page) {
  const coat = await openScene(page, 'Before the Recital', 'Coat-dress');
  const start = await board(page), original = await bounds(page, coat.id);
  assert.equal(Number(await sizeInput(page).inputValue()), 24);
  await sizeInput(page).fill('21.6');
  await button(page, '+1 cm').click();
  near(Number(await sizeInput(page).inputValue()), 22.6);
  await sizeInput(page).press('ArrowUp');
  near(Number(await sizeInput(page).inputValue()), 23.6);
  await sizeInput(page).press('ArrowDown');
  await button(page, '−1 cm').click();
  near(Number(await sizeInput(page).inputValue()), 21.6);
  assert.deepEqual(await board(page), start, 'Draft nudges leave the board untouched until applied');
  await resize(page, 20);
  const smaller = await bounds(page, coat.id), fitted = await board(page);
  near(smaller.width, original.width * 20/24);
  near(smaller.height, original.height * 20/24);
  near(smaller.top, original.top);
  const resized = fitted.items.find(i => i.id === coat.id);
  assert.deepEqual(resized.snapshot.geometries, coat.snapshot.geometries, 'Fold and paper coordinates survive sizing');
  assert.deepEqual(resized.snapshot.materials, coat.snapshot.materials, 'Printed faces survive sizing');
  checkRest(start, fitted, coat.id);
  await button(page, 'Undo').click();
  assert.deepEqual(await board(page), start, 'One Undo restores the complete arrangement');

  await resize(page, 20);
  // The coat starts beside the doll. Nudge it against the right margin at its smaller size.
  const right = button(page, 'Move right');
  for (let i = 0; i < 8; i++) await right.click();
  const atEdge = await bounds(page, coat.id);
  assert.ok(atEdge.boardWidth / 2 - atEdge.right < .1, 'The coat reached the right margin');
  await resize(page, 24);
  const enlarged = await bounds(page, coat.id), saved = await board(page);
  near(enlarged.width, original.width);
  assert.ok(enlarged.right <= atEdge.right + .00001, 'Growth at the margin keeps the coat on the board');
  checkRest(start, saved, coat.id);
  await page.reload({waitUntil:'domcontentloaded'});
  await openBoard(page);
  assert.deepEqual(await board(page), saved, 'Size and position survive reload');
}

async function plum(page) {
  const skirt = await openScene(page, 'The First Plum Blossom', 'Wrap skirt');
  const start = await board(page);
  await resize(page, 16);
  const fitted = await bounds(page, skirt.id);
  const input = await sizeInput(page).boundingBox();
  assert.ok(input.x >= 0 && input.x + input.width <= page.viewportSize().width, 'Sizing input fits the narrow board');
  await button(page, 'Refold this skirt').click();
  const element = await page.locator('iframe[title="Refold this skirt"]').elementHandle();
  const frame = await element.contentFrame();
  await frame.getByLabel('Folding steps').waitFor();
  assert.equal(await frame.locator('body').evaluate(() => Number(new URL(location.href).searchParams.get('square'))), 16);
  const count = await frame.locator('body').evaluate(() => paperCouture.timeline.ops.length);
  for (let step = 0; step < count; step++) {
    await frame.getByLabel('Folding steps').locator('.btn-primary').click();
    await frame.waitForFunction(next => !paperCouture.controller.moving && paperCouture.controller.step === next, step + 1);
  }
  await button(frame, 'Put skirt back').click();
  const current = await board(page), rendered = await bounds(page, skirt.id);
  near(rendered.width, fitted.width);
  near(rendered.height, fitted.height);
  const back = current.items.find(i => i.id === skirt.id);
  assert.equal(back.paperSize.sideCm, 16);
  assert.deepEqual(back.snapshot.materials, skirt.snapshot.materials);
  checkRest(start, current, skirt.id);
}

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  try {
    for (const [test, viewport] of [[recital, {width:1280, height:900}], [plum, {width:320, height:740}]]) {
      const page = await browser.newPage({viewport, hasTouch: viewport.width === 320, reducedMotion:'reduce'});
      page.setDefaultTimeout(60000);
      const errors = [];
      page.on('pageerror', e => errors.push(String(e)));
      await test(page);
      assert.deepEqual(errors, []);
      await page.close();
    }
    console.log('Garment sizing: the coat resizes independently, respects the board edge, undoes and reloads. The 16 cm skirt refolds at its new size on a 320 px board.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
