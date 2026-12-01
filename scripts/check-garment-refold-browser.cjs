// Rework the fitted recital coat through the ordinary controls, including a saved
// board from before the coat recorded its fold choices. Fresh browser profile.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173';
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}, reducedMotion:'reduce'});
    page.setDefaultTimeout(60000);
    const button = (scope,name) => scope.getByRole('button',{name,exact:true});
    const openBoard = () => page.getByRole('button',{name:/^View board/}).click();
    const read = () => page.evaluate(() => JSON.parse(JSON.stringify(paperCouture.pinboard.state)));
    const coatOf = state => state.items.find(item => item.title.startsWith('Coat-dress'));
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.goto(new URL('?studio=1', base).href);
    await openBoard();
    await button(page,'Open Before the Recital').click();
    await button(page,'Try the coat on').click();
    const legacy = await read();
    delete coatOf(legacy).foldRecipe;
    await page.evaluate(board => localStorage.setItem('paper-couture.pinboard.v1',JSON.stringify(board)),legacy);
    await page.reload();
    await openBoard();
    const edit = button(page,'Refold this coat-dress'), finish = button(page,'Fold and return');
    const table = page.frameLocator('iframe[title="Refold this coat-dress"]');
    await edit.waitFor();
    const before = await read(), original = coatOf(before);
    assert.equal(original.foldRecipe.coat,'print');
    await edit.click();
    await finish.click();
    assert.deepEqual(await read(),before,'Applying an unchanged coat reproduces its frozen folds');
    await edit.click();
    await table.getByRole('radio',{name:'Plum scatter',exact:true}).click();
    await page.getByLabel('Jump to a fold choice').selectOption({label:'Coat colour'});
    await button(table,'Reverse-colour coat').click();
    await finish.click();
    const after = await read(), changed = coatOf(after);
    assert.equal(changed.snapshot.materials.find(m => m.paper?.side === 'front').paper.id,'plum-scatter');
    assert.equal(changed.foldRecipe.coat,'reverse');
    assert.notDeepEqual(changed.snapshot.geometries,original.snapshot.geometries);
    for (const prop of ['id','x','y','tilt','paperSize','pin']) assert.deepEqual(changed[prop],original[prop]);
    assert.deepEqual(after.appearance,before.appearance);
    assert.deepEqual(after.items.filter(i=>i.id!==changed.id),before.items.filter(i=>i.id!==changed.id));
    assert.deepEqual(after.items.map(i=>i.id),before.items.map(i=>i.id));
    assert(await page.evaluate(id=>paperCouture.pinboard.decor.wornPanels.root.children.some(p=>p.userData.boardId===id && p.visible),changed.id));
    if (process.env.CAPTURE) {
      await page.locator('.board-finish').evaluate(section => {section.open = true});
      await button(page,'Photograph').click();
      const [image] = await Promise.all([page.waitForEvent('download'),button(page,'Save photograph').click()]);
      await image.saveAs(process.env.CAPTURE);
      await button(page,'Back to arranging').click();
    }
    await edit.click();
    await page.getByLabel('Jump to a fold choice').selectOption({label:'Coat colour'});
    assert.equal(await button(table,'Reverse-colour coat').getAttribute('aria-pressed'),'true');
    assert.equal(await table.getByRole('radio',{name:'Plum scatter',exact:true}).getAttribute('aria-checked'),'true');
    await button(page,'Cancel refold').click();
    await button(page,'Undo').click();
    assert.deepEqual(await read(),before);
    await edit.click();
    await table.getByRole('radio',{name:'Plum scatter',exact:true}).click();
    await finish.click();
    const retained=await read();
    await page.reload(); await openBoard();
    assert.deepEqual(await read(),retained,'Changed paper and its fold choices survive reload');
    assert.deepEqual(errors,[]);
    console.log('Refitted recital coat: recovered its earlier recipe, reproduced unchanged, switched paper and coat side, stayed worn, and survived cancellation, Undo and reload.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
