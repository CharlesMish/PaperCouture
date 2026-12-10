// A real return trip through the shared folding table, without changing the
// owner's board. State hooks are observations; controls perform the edits.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    // Restricted browser runners can fetch the live origin through Node while
    // retaining its actual CSP and other response headers.
    if (process.env.NODE_FETCH_TRANSPORT) await page.route('**/*', async route => {
      if (new URL(route.request().url()).origin !== new URL(base).origin) return route.continue();
      const response = await fetch(route.request().url());
      const headers = Object.fromEntries(response.headers);
      for (const key of ['content-encoding','content-length','transfer-encoding']) delete headers[key];
      await route.fulfill({status:response.status,headers,body:Buffer.from(await response.arrayBuffer())});
    });
    page.setDefaultTimeout(60000);
    const errors=[]; page.on('pageerror', e=>errors.push(e.message));
    const button = name=>page.getByRole('button',{name,exact:true});
    const state = ()=>page.evaluate(()=>JSON.parse(JSON.stringify(pavilionStudy.getState())));
    const picture = async()=>require('node:crypto').createHash('sha256').update(await page.locator('#garden').evaluate(c=>c.toDataURL())).digest('hex');
    await page.goto(new URL('studies/pavilion/index.html',base).href);
    await page.waitForFunction(()=>window.pavilionStudy);
    // The previous version's save migrates its placement, without a load-time write.
    const initial=await state(); const legacy={...initial,version:1}; delete legacy.items;
    await page.evaluate(legacy=>{
      localStorage.setItem(pavilionStudy.saveKey,JSON.stringify(legacy));
      localStorage.setItem('paper-couture.pinboard.v1','leave-main-board-alone');
    },legacy);
    await page.reload();await page.waitForFunction(()=>window.pavilionStudy);
    // It restores the garments of its own time, not today's scene garments: the classic-shouldered top
    // and the skirt in its earlier place, before fresh openings were centred and deepened.
    const historical=require('../studies/plum-stage/historical-garments.json').items.map((item,i)=>({...item,x:i===2?0:item.x}));
    assert.equal(historical[1].x,-2.7755575615628914e-17); assert.deepEqual(historical[0].foldRecipe,{design:'wrap-top'});
    assert.notDeepEqual(initial.items[0].snapshot,historical[0].snapshot,'fresh openings wear the deeper top');
    assert.deepEqual(await state(),{...initial,items:historical});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(pavilionStudy.saveKey)).version),1);
    // With deeper shoulders now the default, its classic top still refolds unchanged.
    await page.getByLabel('Choose a piece',{exact:true}).selectOption('top');
    await button('Paper, pattern & Refold').click();const top=page.frameLocator('.refold-table iframe');await top.getByLabel('Folding steps').waitFor();
    assert.equal(await top.locator('body').evaluate(()=>new URLSearchParams(location.search).get('shoulder')),'classic','the table opens with the classic shoulders it was folded with');
    await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
    assert.deepEqual((await state()).items,historical,'an unchanged Refold keeps the historical top exactly');
    const beforeStorage=await page.evaluate(()=>({...localStorage}));
    await button('Try the capelet on').click();await button('Walk beneath the roof').click();
    await page.getByLabel('Choose a piece',{exact:true}).selectOption('skirt');
    const before=await state(), beforeImage=await picture();
    await page.getByLabel('Paper square (cm)',{exact:true}).fill('18');
    await button('Apply paper size').click();
    const smaller=await state();assert.equal(smaller.items[1].paperSize.sideCm,18);
    assert.deepEqual(smaller.doll,before.doll);assert.deepEqual(smaller.worn,before.worn);
    assert.deepEqual(smaller.items[0],before.items[0]);assert.deepEqual(smaller.items[2],before.items[2]);
    assert.notEqual(await picture(),beforeImage,'resize actually changes the drawing');
    await button('Undo').click();assert.deepEqual(await state(),before);assert.equal(await picture(),beforeImage);
    await page.getByLabel('Paper square (cm)',{exact:true}).fill('18');await button('Apply paper size').click();
    const resized=await state(); const resizedImage=await picture();
    const open=async()=>{await button('Paper, pattern & Refold').click();await page.frameLocator('.refold-table iframe').getByLabel('Folding steps').waitFor();};
    await open();
    const table=page.frameLocator('.refold-table iframe');
    assert.equal(await table.locator('body').evaluate(()=>paperCouture.garmentId),'skirt');
    await table.getByRole('button',{name:'Position print',exact:true}).click();
    await table.getByRole('button',{name:'Left',exact:true}).click();
    await table.getByRole('button',{name:'Done',exact:true}).click();
    await button('Cancel refold').click();
    assert.deepEqual(await state(),resized);assert.equal(await picture(),resizedImage);
    await open();
    await table.getByRole('button',{name:'Position print',exact:true}).click();
    await table.getByRole('button',{name:'Left',exact:true}).click();
    await table.getByRole('button',{name:'Done',exact:true}).click();
    await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
    const changed=await state();
    assert.deepEqual(changed.doll,resized.doll);assert.deepEqual(changed.worn,resized.worn);assert.deepEqual(changed.loose,resized.loose);
    assert.deepEqual(changed.items[0],resized.items[0]);assert.deepEqual(changed.items[2],resized.items[2]);
    assert.equal(changed.items[1].paperSize.sideCm,18);assert.equal(changed.items[1].y,resized.items[1].y);
    assert.notDeepEqual(changed.items[1].snapshot,resized.items[1].snapshot);
    const changedImage=await picture();assert.notEqual(changedImage,resizedImage,'the new print is drawn');
    await button('Undo').click();assert.deepEqual(await state(),resized);assert.equal(await picture(),resizedImage);
    await open();await table.getByRole('button',{name:'Position print',exact:true}).click();
    await table.getByRole('button',{name:'Left',exact:true}).click();await table.getByRole('button',{name:'Done',exact:true}).click();
    await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
    await page.reload();await page.waitForFunction(()=>window.pavilionStudy);
    assert.deepEqual(await state(),changed);assert.equal(await picture(),changedImage);
    await button('Flat arrangement').click();assert.deepEqual((await state()).items,changed.items);
    await button('Shallow stage').click();assert.equal(await picture(),changedImage);
    // A second unchanged refold starts with the edited print and smaller square.
    await page.getByLabel('Choose a piece',{exact:true}).selectOption('skirt');await open();
    assert.deepEqual(await table.locator('body').evaluate(()=>paperCouture.printPosition),changed.items[1].snapshot.materials.find(m=>m.paper?.side==='front').paper.position);
    await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
    assert.deepEqual((await state()).items[1].snapshot,changed.items[1].snapshot);
    const allStorage=await page.evaluate(()=>({...localStorage}));delete allStorage['paper-couture:pavilion-study:1'];delete beforeStorage['paper-couture:pavilion-study:1'];
    assert.deepEqual(allStorage,beforeStorage,'refolding leaves all unrelated storage intact');
    await page.setViewportSize({width:390,height:844});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:'/tmp/pavilion-edit-phone.png',fullPage:true});
    await open();
    assert(await button('Fold and return').isVisible());
    assert((await button('Fold and return').boundingBox()).height>=44);
    await button('Cancel refold').click();
    // A newer save in another tab must not be overwritten by this stale view.
    await page.evaluate(()=>localStorage.setItem(pavilionStudy.saveKey,'newer-tab-save'));
    await button('Back to the path').click();
    assert.equal(await page.evaluate(()=>localStorage.getItem(pavilionStudy.saveKey)),'newer-tab-save');
    assert.deepEqual(errors,[]);
    console.log('PASS pavilion version 1 save with its historical garments and an unchanged classic-top Refold under the deeper default, resize, actual print refold, cancellation, Undo, exact reload, subsequent refold, shared flat/stage outfit, legacy save and unrelated storage.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
