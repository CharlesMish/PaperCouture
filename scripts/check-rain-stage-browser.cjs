/* Production build, real controls/pointer/touch. rainStudy exposes observations only. */
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const out = process.env.OUT_DIR || '/tmp/rain-stage-check'; fs.mkdirSync(out, {recursive:true});
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try {
 const page = await browser.newPage({viewport:{width:1440,height:1100},acceptDownloads:true}); page.setDefaultTimeout(60000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const button=n=>page.getByRole('button',{name:n,exact:true}), choose=p=>page.getByLabel('Choose a piece',{exact:true}).selectOption(p);
 const state=()=>page.evaluate(()=>JSON.parse(JSON.stringify(rainStudy.getState()))), inspect=()=>page.evaluate(()=>rainStudy.inspect());
 const pixels=()=>page.locator('#garden').evaluate(c=>c.toDataURL());
 const photo=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await pixels()).split(',')[1],'base64'));
 const point=async p=>{const b=await page.locator('#garden').boundingBox();return{x:b.x+p.x*b.width/1200,y:b.y+p.y*b.height/900};};
 const pick=part=>page.evaluate(part=>{const c=part==='doll'?rainStudy.head():rainStudy.garmentCentre(part);for(let r=0;r<300;r+=6)for(let a=0;a<24;a++){const p={x:c.x+Math.cos(a/24*Math.PI*2)*r,y:c.y+Math.sin(a/24*Math.PI*2)*r};if(rainStudy.hit(p.x,p.y)===part)return p;}return null;},part);
 const drag=async(from,to)=>{assert(from,'reachable drawn paper');const a=await point(from),b=await point(to);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:12});await page.mouse.up();};
 await page.goto(new URL('studies/index.html',base).href);
 const others={'paper-couture.pinboard.v1':'old-board-do-not-overwrite','paper-couture:pavilion-study:1':'pavilion-untouched','paper-couture:gate-study:1':'gate-untouched'};
 await page.evaluate(o=>{for(const[k,v]of Object.entries(o))localStorage.setItem(k,v);},others);
 await page.getByRole('link',{name:'Try the editable rain doorway',exact:true}).click();await page.waitForFunction(()=>window.rainStudy);
 const initial=await state(), start=await inspect();assert.equal(initial.items.length,5);
 const source=JSON.parse(fs.readFileSync(path.join(__dirname,'../src/scenes/rain-shelter-planter.board.json'),'utf8'));
 for(let i=0;i<5;i++){assert.deepEqual(initial.items[i].snapshot,source.items[i].snapshot);assert.deepEqual(initial.items[i].foldRecipe,source.items[i].foldRecipe);assert.deepEqual(initial.items[i].paperSize,source.items[i].paperSize);assert.equal(initial.items[i].tilt,source.items[i].tilt);}
 assert(Object.values(initial.worn).every(Boolean));
 assert(Math.abs(start.soleY-start.ground)<1e-6);await photo('01-opening');
 for(const p of ['doll','skirt','shirt','leftBoot','rightBoot','umbrella'])assert(await pick(p),p+' reachable in opening');
 await button('Open umbrella').click();assert.equal((await state()).items[4].foldRecipe.umbrella,'open');assert.deepEqual((await inspect()).grip,start.grip);await photo('02-open-umbrella');
 const beforeWalk=await state(), h=await pick('doll');await drag(h,{x:h.x-100,y:h.y-45});const walked=await state();assert(walked.doll.x<beforeWalk.doll.x);assert.deepEqual(walked.items,beforeWalk.items);assert.deepEqual(walked.worn,beforeWalk.worn);
 await button('Approach the doorway').click();assert.equal((await state()).doll.depth,.8);assert(Math.abs((await inspect()).soleY-(await inspect()).ground)<1e-6);await photo('03-approach');
 assert(await pick('umbrella'),'held umbrella still reachable near doorway');assert(await pick('doll'),'head remains reachable');
 await button('Close umbrella').click();assert.deepEqual((await inspect()).grip,start.grip);await photo('04-at-door-closed');
 // Drag the shirt off and put it back using the selector, then restore the same state with Undo.
 const dressed=await state(), sh=await pick('shirt');await drag(sh,{x:1050,y:430});assert.equal((await state()).worn.shirt,false);
 await choose('shirt');await button('Put on').click();assert.equal((await state()).worn.shirt,true);await button('Undo').click();assert.equal((await state()).worn.shirt,false);await button('Undo').click();assert.deepEqual(await state(),dressed);
 // Resizing the umbrella keeps its hand anchor and companion square; reload validates the new record.
 await choose('umbrella');await page.getByLabel('Paper square (cm)',{exact:true}).fill('18.37');await button('Apply paper size').click();
 const small=await state(), grip=(await inspect()).grip;assert.equal(small.items[4].paperSize.sideCm,18.37);assert.deepEqual(small.items[4].paperSize.companionCm,[14.7]);assert(Math.hypot(grip.x-start.grip.x,grip.y-start.grip.y)<1e-10);
 await page.reload();await page.waitForFunction(()=>window.rainStudy);assert.deepEqual(await state(),small);
 // Full Refold: Cancel discards a paper change, return applies it, Undo restores it.
 const table=page.frameLocator('.refold-table iframe');
 const refold=async()=>{await button('Paper, pattern & Refold').click();await table.getByLabel('Folding steps').waitFor();await button('Fold and return').waitFor();};
 await choose('shirt');const before=await state();await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Cancel refold').click();assert.deepEqual(await state(),before);
 await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
 const changed=await state();assert.notDeepEqual(changed.items[1].snapshot,before.items[1].snapshot);assert.deepEqual(changed.doll,before.doll);assert.deepEqual(changed.worn,before.worn);await photo('05-changed-outfit');
 await button('Undo').click();assert.deepEqual(await state(),before);
 // Umbrella Refold also retains its grip (including its nonzero tilt).
 await choose('umbrella');await refold();await table.getByRole('radio',{name:'Oat linen',exact:true}).click();await button('Fold and return').click();await page.locator('.refold-table').waitFor({state:'detached'});
 const newGrip=(await inspect()).grip;assert(Math.hypot(newGrip.x-start.grip.x,newGrip.y-start.grip.y)<1e-8);await button('Undo').click();
 // Occluding foreground intercepts presses on both dressed and laid-out pieces.
 await choose('doll');await button('Move farther back or up').click();await button('Move farther back or up').click();for(let i=0;i<8;i++)await button('Move left').click();
 const masked=await page.evaluate(()=>{let n=0;for(let y=180;y<700;y+=8)for(let x=482;x<502;x+=4)if(rainStudy.occludes(x,y)){n++;if(rainStudy.hit(x,y))throw Error('picked through return');}return n;});assert(masked>100);
 await choose('shirt');await button('Lay beside her').click();const centre=await page.evaluate(()=>rainStudy.garmentCentre('shirt')),loosePick=await pick('shirt');await drag(loosePick,{x:loosePick.x+985-centre.x,y:loosePick.y+750-centre.y});
 assert.equal(await page.evaluate(()=>rainStudy.hit(985,805)),undefined,'planter masks loose shirt');await choose('shirt');await button('Put on').click();assert.equal((await state()).worn.shirt,true,'selector reaches covered garment');
 await button('Back to the pavement').click();const saved=await state(),image=await pixels();await page.reload();await page.waitForFunction(()=>window.rainStudy);assert.deepEqual(await state(),saved);assert.equal(await pixels(),image);
 const download=page.waitForEvent('download');await button('Photograph').click();const d=await download;await d.saveAs(path.join(out,'download.png'));assert.equal(fs.readFileSync(path.join(out,'download.png')).toString('base64'),(await pixels()).split(',')[1]);
 await button('Flat arrangement').click();assert.deepEqual((await state()).items,saved.items);await button('Shallow stage').click();
 for(const viewport of [{width:1024,height:1366},{width:820,height:1180},{width:390,height:844},{width:320,height:568}]){await page.setViewportSize(viewport);await choose('umbrella');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await button('Open umbrella').scrollIntoViewIfNeeded();assert((await button('Open umbrella').boundingBox()).height>=44);await page.screenshot({path:path.join(out,`layout-${viewport.width}.png`),fullPage:true});}
 await page.setViewportSize({width:1024,height:1366});await page.locator('#garden').scrollIntoViewIfNeeded();const hp=await point(await pick('doll')),session=await page.context().newCDPSession(page);await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hp.x,y:hp.y}]});await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:hp.x-25,y:hp.y-15}]});await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.notDeepEqual((await state()).doll,saved.doll);
 assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(others)),others);assert.deepEqual(errors,[]);
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({opening:start,gripPreserved:true,foregroundSamples:masked,checks:'dress, walk, open/close, resize, paper Refold, Cancel, Undo, reload, photograph, touch, responsive layouts, save isolation'},null,2));
 console.log('PASS rain stage: five real pieces, grip-preserving umbrella, editing, foreground picking, saves, photo, touch and narrow layouts.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
