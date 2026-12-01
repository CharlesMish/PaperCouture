// Worn layers use the real paper facets. Exercise both garments on a fresh board.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199';
const evidence = process.env.CAPTURE_DIR;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const kind of ['shirt', 'coat']) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const button = name => page.getByRole('button', { name, exact: true });
      await page.goto(new URL('?studio=1', base).href,{waitUntil:'domcontentloaded'});
      await page.getByRole('button', { name: /^View board/ }).click();
      await button(kind === 'shirt' ? 'Open Fish Market Saturday' : 'Open Before the Recital').click();
      await page.waitForFunction(() => paperCouture.pinboard.state.items.length > 0);
      const canvas = page.locator('.pinboard-canvas');
      const details = () => page.evaluate(kind => {
        const b = paperCouture.pinboard;
        const garment = b.state.items.find(i => i.title.startsWith(kind === 'shirt' ? 'Camp-collar shirt' : 'Coat-dress'));
        const group = b.groups.get(garment.id), info = b.decor.guideInfo(kind === 'shirt' ? 'right' : 'one');
        const pair = b.decor.wornPanels.root.children.find(part => part.userData.boardId === garment.id);
        return { id: garment.id, x: garment.x, y: garment.y, doll: info.pose, worn: !!pair?.visible,
          count: group.children[0].geometry.getIndex()?.count ?? group.children[0].geometry.getAttribute('uv').count };
      }, kind);
      async function point(x, y) {
        const box = await canvas.boundingBox();
        return { x: box.x + (.5+x/4.8)*box.width, y: box.y + (.5-y/5.6)*box.height };
      }
      async function drag(x, y, dx, dy) {
        const a = await point(x,y), z = await point(x+dx,y+dy);
        await page.mouse.move(a.x,a.y); await page.mouse.down();
        await page.mouse.move(z.x,z.y,{steps:5}); await page.mouse.up();
      }
      let d = await details();
      if (kind === 'coat') {
        assert(!d.worn, 'The loose coat has its complete backing');
        const full = d.count;
        const original = await page.evaluate(() => JSON.stringify(paperCouture.pinboard.state));
        await button('Try the coat on').click();
        assert((await details()).worn, 'One click fits the loose coat with no selection or drag');
        await button('Undo').click();
        assert.equal(await page.evaluate(() => JSON.stringify(paperCouture.pinboard.state)), original);
        await drag(d.x-.34, d.y-.25, d.doll.x-d.x, 0);
        d = await details(); assert(d.worn); assert(d.count < full);
        const layers = await page.evaluate(() => {
          const b=paperCouture.pinboard, gx=b.state.appearance.guideTransforms.one.x;
          const item = name => b.groups.get(b.state.items.find(i=>i.title.startsWith(name)).id);
          const q = (x,y) => [b.decor.paperOver(x,y,item('Coat')), b.decor.paperOver(x,y,item('One'))];
          return { opening:q(gx,-.48), front:q(gx-.43,-.48) };
        });
        assert.deepEqual(layers.opening,[false,true],'The gown shows through the centre below the lapels');
        assert.deepEqual(layers.front,[true,true],'The paper front still covers the gown at the side');
      } else {
        assert(d.worn);
        const atNeck = await page.evaluate(() => {
          const b=paperCouture.pinboard, doll=b.state.appearance.guideTransforms.right;
          const group=b.groups.get(b.state.items.find(i=>i.title.startsWith('Camp')).id);
          const y=doll.y+.97;
          b.decor.paperOver(doll.x,y,group);
          const cardAtNeck = !b.decor.visibleBackAt(b.decor.ray) && b.decor.guideAt(doll.x,y);
          b.decor.paperOver(doll.x,y-.16,group);
          const placket = b.decor.visibleBackAt(b.decor.ray);
          return [cardAtNeck, placket?.object.parent.userData.boardId];
        });
        assert.deepEqual(atNeck,['right',d.id],'The neck is exposed between the collar points and the shirt placket below it is still pickable');
      }
      if (evidence) {
        fs.mkdirSync(evidence,{recursive:true});
        // Photograph mode removes selection outlines for a useful comparison.
        await page.locator('.board-finish').evaluate(e=>e.open=true);
        await button('Photograph').click();
        const download = page.waitForEvent('download'); await button('Save photograph').click();
        await (await download).saveAs(path.join(evidence,kind+'-worn.png'));
        await button('Back to arranging').click();
      }
      console.log(kind+' neckline and visible layers verified');
      // Undo a real drag from a lapel: loose on the board, then worn again.
      d=await details();
      await drag(d.x-.28,d.y+.15,kind==='coat' ? 1.5 : -.55,0);
      assert(!(await details()).worn,'The complete fold returns as it leaves the neck');
      await button('Undo').click(); assert((await details()).worn);
      if (kind === 'shirt') {
        // Resize the card under the shirt, then move the shirt back to the neck.
        await page.locator('.board-finish').evaluate(e=>e.open=true);
        await page.locator('.board-guide-adjust').evaluate(e=>e.open=true);
        await page.getByLabel('Guide to adjust',{exact:true}).selectOption('right');
        await page.getByLabel('Doll movement',{exact:true}).selectOption('doll');
        await page.getByLabel('Guide size',{exact:true}).fill('129');
        await page.getByLabel('Guide size',{exact:true}).dispatchEvent('change');
        assert(!(await details()).worn,'An enlarged doll can sit behind a deliberately misplaced shirt');
        await page.locator('.board-finish').evaluate(e=>e.open=false);
        await drag(d.x-.28,d.y+.15,0,.29);
        assert((await details()).worn,'Lifting the shirt to the larger doll’s shoulders fits its collar again');
        await page.getByLabel('Selected board piece').selectOption(d.id);
        await page.getByLabel('Selected piece paper square in centimetres').fill('23');
        await button('Apply paper size').click();
        assert((await details()).worn,'Resizing the worn piece rebuilds its layers at the new paper scale');
        await page.reload({waitUntil:'domcontentloaded'}); await page.getByRole('button',{name:/^View board/}).click();
        assert((await details()).worn,'The saved paper size and doll restore the worn result');
      }
      await context.close();
    }
    console.log('Camp shirt exposes card between the collar points; the open coat reveals the gown. Moving and Undo switch the same sheet between flat and worn.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
