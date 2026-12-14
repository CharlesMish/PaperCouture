/* Coherent scene entrances, paired editing, First Tracks and the chosen Rain outfit.
 * Real controls and photographs against the production build; Chromium emulation. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/editable-scenes-check'; fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM, args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try {
 const page=await browser.newPage({viewport:{width:1440,height:1100},acceptDownloads:true});page.setDefaultTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const button=n=>page.getByRole('button',{name:n,exact:true}),choose=p=>page.getByLabel('Choose a piece',{exact:true}).selectOption(p);
 let hook='tracksStage';
 const ready=()=>page.waitForFunction(h=>window[h],hook), state=()=>page.evaluate(h=>JSON.parse(JSON.stringify(window[h].getState())),hook), inspect=()=>page.evaluate(h=>window[h].inspect(),hook);
 const pixels=()=>page.locator('#garden').evaluate(c=>c.toDataURL());
 const photo=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await pixels()).split(',')[1],'base64'));
 const others={'paper-couture.pinboard.v1':'workshop-kept','paper-couture:pavilion-study:1':'plum-kept','paper-couture:rain-doorway-stage:1':'rain-kept','paper-couture:recital-room-study:1':'recital-kept'};
 await page.goto(new URL('index.html',base).href);
 await page.locator('.editable-scenes').waitFor();
 assert.equal(await page.locator('.diorama-card').count(),6);assert.equal(await page.locator('.scene-card').count(),5);
 await page.evaluate(o=>Object.entries(o).forEach(([k,v])=>localStorage.setItem(k,v)),others);
 await page.locator('.diorama-card').filter({hasText:'First Tracks'}).click();await ready();
 const initial=await state();assert(!initial.worn.rightMitten);const feet=await inspect();assert(Math.abs(feet.paintedBottom-feet.ground)<1,'painted boot soles touch the snow');await photo('tracks-opening');
 await button('Put on the spare mitten').click();assert((await state()).worn.rightMitten);
 const both=await state();await photo('tracks-mittens');
 await button('Walk toward the tree').click();assert.equal((await state()).doll.depth,.8);assert.deepEqual((await state()).items,both.items);const far=await inspect();assert(Math.abs(far.paintedBottom-far.ground)<1,'soles stay grounded as she recedes');await photo('tracks-approach');
 // A matched resize keeps each handed snapshot, hand anchor and tilt.
 await choose('leftMitten');assert.equal(await button('Unlink this pair').count(),1);
 const before=await state();await page.getByLabel('Paper square (cm)',{exact:true}).fill('7');await button('Apply paper size').click();
 const sized=await state();for(const i of [5,6]){assert.equal(sized.items[i].paperSize.sideCm,7);assert.equal(sized.items[i].x,before.items[i].x);assert.equal(sized.items[i].y,before.items[i].y);assert.equal(sized.items[i].tilt,before.items[i].tilt);}
 await button('Undo').click();assert.deepEqual(await state(),before);
 // Unlinked edits really stay independent; rematching is reversible.
 await button('Unlink this pair').click();await page.getByLabel('Paper square (cm)',{exact:true}).fill('7');await button('Apply paper size').click();assert.equal((await state()).items[6].paperSize.sideCm,6);
 const separate=await state();await button('Match this pair').click();assert.equal((await state()).items[6].paperSize.sideCm,7);await button('Undo').click();assert.deepEqual(await state(),separate);
 await button('Restore opening').click();await choose('leftMitten');
 const table=page.frameLocator('.refold-table iframe');
 const refold=async()=>{await button('Paper, pattern & Refold').click();await table.getByLabel('Folding steps').waitFor();await button('Fold and return').waitFor();};
 const origin=await state();await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Cancel refold').click();assert.deepEqual(await state(),origin);
 await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
 const changed=await state();const paper=i=>i.snapshot.materials.find(m=>m.paper?.side==='front').paper;
 assert.deepEqual(paper(changed.items[5]),paper(changed.items[6]));assert.notDeepEqual(paper(changed.items[5]),paper(origin.items[5]));await photo('tracks-changed-paper');
 await page.reload();await ready();assert.deepEqual(await state(),changed);
 // Drift is actually drawn over the same pixels it blocks. The selector reaches the mitten beneath it.
 const covered=await page.evaluate(h=>{let n=0;for(let y=780;y<850;y+=5)for(let x=800;x<1130;x+=5)if(window[h].occludes(x,y)){n++;if(window[h].hit(x,y))throw Error('picking through snow');}return n},hook);assert(covered>100);
 await choose('rightMitten');await button('Put on').click();assert((await state()).worn.rightMitten);
 await choose('coat');await button('Lay beside her').click();assert(!(await state()).worn.coat);await photo('tracks-coat-aside');await button('Put on').click();
 // Both scenes return to the same scene collection without overwriting other saves.
 await page.getByRole('link',{name:'← Print collection',exact:true}).click();
 await page.locator('.scene-studies-link').click();
 await page.getByRole('region',{name:'Editable dioramas'}).getByRole('link').filter({hasText:'A Little Rain'}).click();hook='rainDiorama';await ready();
 const rain=await state(),j=(await inspect()).junction;assert(rain.worn.over&&!rain.worn.under);assert.equal(j.bottom,'skirt');assert(j.over);assert.equal(j.visible.cardBetween,0);await photo('rain-opening');
 await button('Open umbrella').click();await button('Approach the doorway').click();assert((await inspect()).gripFromHandPx<.01);await photo('rain-approach');
 await button('Try the pleated skirt').click();assert.equal((await inspect()).junction.bottom,'pleats');await photo('rain-pleated');await button('Close umbrella').click();assert((await inspect()).gripFromHandPx<.01);
 await choose('blouse');await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});assert.equal((await state()).items[1].foldRecipe.design,'blouse');await photo('rain-changed-paper');
 await button('Undo').click();await button('Try the wrap skirt').click();
 const saved=await state(),image=await pixels();await page.reload();await ready();assert.deepEqual(await state(),saved);assert.equal(await pixels(),image);
 const download=page.waitForEvent('download');await button('Photograph').click();await(await download).saveAs(path.join(out,'photograph.png'));assert.equal(fs.readFileSync(path.join(out,'photograph.png')).toString('base64'),image.split(',')[1]);
 for(const [slug,h]of[['rain-diorama','rainDiorama'],['tracks','tracksStage']]){
  await page.goto(new URL(`studies/${slug}/index.html`,base).href);hook=h;await ready();
  for(const width of[390,768]){await page.setViewportSize({width,height:1000});await choose(slug==='tracks'?'rightMitten':'blouse');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${slug} ${width}`);await page.screenshot({path:path.join(out,`${slug}-${width}.png`),fullPage:true});}
 }
 assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(others)),others);
 assert.deepEqual(errors,[]);
 console.log('PASS editable scenes: four entrances, tucked Rain and alternate skirt, seven-piece First Tracks, matching paper/size, unlink, anchors, Refold/cancel/Undo, drift picking, save isolation, reload, photograph and phone/tablet layouts.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
