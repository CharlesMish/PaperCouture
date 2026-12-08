/* Real pointer/keyboard interactions against a production build. No state writes
 * through the inspection hook. Run with BASE_URL, PLAYWRIGHT_MODULE and CHROMIUM. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/pavilion-check';
fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1, acceptDownloads: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const button = name => page.getByRole('button', { name, exact: true });
  const state = () => page.evaluate(() => pavilionStudy.getState());
  const point = async p => { const b = await page.locator('#garden').boundingBox(); return { x:b.x+p.x*b.width/1200, y:b.y+p.y*b.height/900 }; };
  const pickPoint = part => page.evaluate(part => {
    const c = part === 'doll' ? pavilionStudy.head() : pavilionStudy.garmentCentre(part);
    for (let r = 0; r < 220; r += 6) for (let a = 0; a < 24; a++) {
      const x = c.x + Math.cos(a/24*Math.PI*2)*r, y = c.y + Math.sin(a/24*Math.PI*2)*r;
      if (pavilionStudy.hit(x,y) === part) return {x,y};
    }
    return null;
  }, part);
  const drag = async (from, to) => { assert(from, 'a drawn point is reachable'); const a=await point(from),b=await point(to);
    await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:8});await page.mouse.up(); };
  const photo = async name => {
    const data = await page.locator('#garden').evaluate(c=>c.toDataURL('image/png').split(',')[1]);
    fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
  };
  try {
    await page.goto(new URL('studies/index.html',base).href);
    await page.evaluate(()=>{localStorage.setItem('paper-couture.pinboard.v1','preserve-this-old-board');localStorage.setItem('pavilion-unrelated-setting','untouched');});
    await page.getByRole('link',{name:'Try the garden pavilion',exact:true}).click();
    await page.waitForFunction(()=>window.pavilionStudy);
    const initial=await state();
    assert.deepEqual(initial.worn,{top:true,skirt:true,capelet:false});
    await photo('stage-opening');
    await button('Flat arrangement').click();await photo('flat-opening');
    assert.equal((await page.evaluate(()=>pavilionStudy.projection())).scale,1);
    await button('Shallow stage').click();
    // Dress by dragging the actual printed paper, preserving pointer offset.
    let start=await pickPoint('capelet');
    const centre=await page.evaluate(()=>pavilionStudy.garmentCentre('capelet'));
    // Canonical target is beside her upper chest; use the one-click state only
    // to measure its target, then Undo and perform the actual drag.
    await button('Try the capelet on').click();
    const target=await page.evaluate(()=>pavilionStudy.garmentCentre('capelet'));
    await button('Undo').click();
    await drag(start,{x:start.x+target.x-centre.x,y:start.y+target.y-centre.y});
    assert.equal((await state()).worn.capelet,true,'capelet dresses with a real drag');
    const beforeWalk=await state(), head=await pickPoint('doll');
    await drag(head,{x:head.x-90,y:head.y-85});
    let after=await state();assert(Math.abs(after.doll.x-(beforeWalk.doll.x-90))<2);
    assert(after.doll.depth>.75);assert.deepEqual(after.worn,beforeWalk.worn);assert.deepEqual(after.loose,beforeWalk.loose);
    for(const part of ['doll','top','skirt','capelet'])assert(await pickPoint(part),part+' remains reachable beneath the roof');
    await photo('stage-walk');
    await button('Flat arrangement').click();const flat=await state();
    assert.deepEqual(flat.doll,after.doll);assert.deepEqual(flat.worn,after.worn);assert.deepEqual(flat.loose,after.loose);
    await photo('flat-walk');await button('Shallow stage').click();
    // Take it off by its front, not a proxy button, and restore with one Undo.
    start=await pickPoint('capelet');await drag(start,{x:1040,y:430});assert.equal((await state()).worn.capelet,false);
    await button('Undo').click();assert.equal((await state()).worn.capelet,true);
    // Reaching through the explicit picker also works for all three garments.
    for(const part of ['top','skirt','capelet']){
      await page.getByLabel('Choose a piece').selectOption(part);await button('Lay beside her').click();
      assert.equal((await state()).worn[part],false);
    }
    for(const part of ['top','skirt','capelet'])assert(await pickPoint(part),'every laid-out garment can be reached');
    for(const part of ['top','skirt','capelet']){
      await page.getByLabel('Choose a piece').selectOption(part);await button('Put on').click();
    }
    await page.getByLabel('Choose a piece').selectOption('doll');
    // A post may occlude the outfit, but the controls must still reach it.
    for(let i=0;i<19;i++)await page.getByRole('button',{name:'Move right',exact:true}).click();
    await page.getByLabel('Choose a piece').selectOption('capelet');await button('Lay beside her').click();await button('Undo').click();
    // Pointer cancellation is not a partial saved move.
    await button('Walk beneath the roof').click();const beforeCancel=await state();
    const h=await point(await pickPoint('doll'));await page.mouse.move(h.x,h.y);await page.mouse.down();await page.mouse.move(h.x+30,h.y+10);
    await page.locator('#garden').press('Escape');await page.mouse.up();assert.deepEqual(await state(),beforeCancel);
    // Reload and Photograph preserve the exact canvas and selected arrangement.
    const saved=await state(), png=await page.locator('#garden').evaluate(c=>c.toDataURL());
    await page.reload();await page.waitForFunction(()=>window.pavilionStudy);assert.deepEqual(await state(),saved);
    assert.equal(await page.locator('#garden').evaluate(c=>c.toDataURL()),png,'reload renders identically');
    const pending=page.waitForEvent('download');await button('Photograph').click();const dl=await pending;
    const file=path.join(out,'download.png');await dl.saveAs(file);const bytes=fs.readFileSync(file);
    assert.equal(bytes.readUInt32BE(16),1200);assert.equal(bytes.readUInt32BE(20),900);
    assert.equal(bytes.toString('base64'),png.split(',')[1],'download is the displayed photograph');
    assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('paper-couture.pinboard.v1'),localStorage.getItem('pavilion-unrelated-setting')]),['preserve-this-old-board','untouched']);
    // Touch uses the same pointer path. The real device/browser remains untried.
    await page.setViewportSize({width:1024,height:1366});await button('Restore opening').click();
    await page.locator('#garden').scrollIntoViewIfNeeded();const touchHead=await point(await pickPoint('doll'));
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchHead.x,y:touchHead.y,radiusX:7,radiusY:7,force:1,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touchHead.x-35,y:touchHead.y-22,radiusX:7,radiusY:7,force:1,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert((await state()).doll.x<initial.doll.x-20);assert((await state()).doll.depth>0);
    await page.screenshot({path:path.join(out,'tablet.png'),fullPage:true});
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no phone horizontal overflow');
    assert(await page.getByRole('button',{name:'Photograph',exact:true}).isVisible());
    for(const b of await page.locator('button:visible').all())assert((await b.boundingBox()).height>=44,'controls at least 44 CSS pixels tall');
    await page.screenshot({path:path.join(out,'phone.png'),fullPage:true});
    await page.reload();await page.waitForFunction(()=>window.pavilionStudy);
    // Malformed/newer save falls back safely without touching the main board.
    await page.evaluate(()=>localStorage.setItem(pavilionStudy.saveKey,JSON.stringify({version:999,doll:{x:0,depth:0}})));
    await page.reload();await page.waitForFunction(()=>window.pavilionStudy);assert.deepEqual(await state(),initial);
    assert.deepEqual(errors,[]);
    console.log('PASS: real dressing/walking drags, all garments reachable, flat/stage comparison, controls behind posts, cancellation, Undo, reload, exact photograph, isolated saves, tablet touch, 390px layout.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1);});
