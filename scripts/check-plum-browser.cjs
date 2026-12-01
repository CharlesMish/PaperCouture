// Fresh contexts only. No personal profiles or existing saves.
// The First Plum Blossom: one doll with a flower at her hip, a capelet to try, and
// a bare twig. Works against the dev server or a production preview: BASE_URL=http://127.0.0.1:5199
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.plum-qa';
fs.mkdirSync(out, { recursive: true });
const recipe = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', 'the-first-plum-blossom.recipe.json'), 'utf8'));
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',acceptDownloads:true});
 const page = await context.newPage(), result = {base,checks:[],errors:[],physicalPhoneTested:false};
 const note = text => { console.log(text); result.checks.push(text); };
 page.setDefaultTimeout(60000); page.on('pageerror',e=>result.errors.push(String(e)));
 const btn = name => page.getByRole('button',{name,exact:true});
 const settle = () => page.waitForFunction(()=>window.paperCouture&&!paperCouture.controller.moving);
 const board = () => page.evaluate(()=>structuredClone(paperCouture.pinboard.state));
 const canvas = () => page.locator('.pinboard-canvas');
 const status = () => page.locator('.board-tools [role=status]').last().innerText();
 const heard = async selector => { const cdp = await context.newCDPSession(page); const {result} = await cdp.send('Runtime.evaluate',{expression:`document.querySelector(${JSON.stringify(selector)})`});
   const {nodes} = await cdp.send('Accessibility.getPartialAXTree',{objectId:result.objectId,fetchRelatives:false}); await cdp.detach(); return {name:nodes[0].name?.value??'',description:nodes[0].description?.value??''}; };
 const px = async (x,y) => { const r=await canvas().boundingBox(), l=await page.evaluate(()=>({w:paperCouture.pinboard.layout.width,h:paperCouture.pinboard.layout.height})); return {x:r.x+(x/l.w+.5)*r.width,y:r.y+(.5-y/l.h)*r.height}; };
 const drag = async (from,to) => { const a=await px(from.x,from.y), z=await px(to.x,to.y); await page.mouse.move(a.x,a.y); await page.mouse.down(); await page.mouse.move((a.x+z.x)/2,(a.y+z.y)/2,{steps:3}); await page.mouse.move(z.x,z.y,{steps:4}); await page.mouse.up(); await page.waitForFunction(()=>!paperCouture.pinboard.drag); };
 const names = {'Cross-wrap top':'top','Wrap skirt':'skirt','Open-front capelet':'capelet'};
 const look = () => page.evaluate(names=>{const b=paperCouture.pinboard,out={};for(const i of b.state.items){const x=b.selection.box.clone().setFromObject(b.groups.get(i.id),true);out[names[i.title.split(' · ')[0]]]={id:i.id,x:i.x,y:i.y,midX:(x.min.x+x.max.x)/2,midY:(x.min.y+x.max.y)/2};}
   out.wears=b.dollCarry('one').items.map(c=>names[b.state.items.find(i=>i.id===c.id).title.split(' · ')[0]]).sort();out.doll={...b.decor.guideInfo('one').pose};out.scenery=b.state.appearance.scenery.map(({kind,x,y})=>({kind,x,y}));return out;},names);
 const hasPaper = (id,x,y) => page.evaluate(({id,x,y})=>{
   const b=paperCouture.pinboard; return b.decor.paperOver(x,y,b.groups.get(id));
 },{id,x,y});
 const head = async () => { const d=(await look()).doll; return {x:d.x,y:d.y+1.36}; };
 const walk = async dx => { const before=await look(), from=await head(); await drag(from,{x:from.x+dx,y:from.y}); const after=await look(), went=after.doll.x-before.doll.x; assert(Math.abs(went-dx)<.03,`She walked ${went}`);
   return {moved:['top','skirt','capelet'].filter(n=>Math.abs(after[n].x-before[n].x-went)<1e-9).sort(),stayed:['top','skirt','capelet'].filter(n=>after[n].x===before[n].x&&after[n].y===before[n].y).sort(),scenery:after.scenery,text:await status()}; };
 try {
  await page.goto(new URL('?studio=1', base).href); await settle(); await page.getByRole('button',{name:/^View board \(0\//}).click();
  const welcome = page.locator('.board-welcome'); assert(await welcome.getByText('Where do you want the eye to find the flower?',{exact:true}).isVisible());
  await btn(`Open ${recipe.title}`).click(); await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===3);
  let state = await board(), s = await look(); const opened = state;
  assert.match(await status(),/^The First Plum Blossom is open\. Where do you want the eye to find the flower\? /);
  assert.deepEqual(state.appearance.guideTransforms,{one:{x:recipe.dolls.one.x,y:recipe.dolls.one.y,scale:1}}); assert.deepEqual(state.appearance.figures.one,{hair:'bob',head:-6,left:12,right:12});
  // Tucked: the top is pinned first and the skirt lies over its hem. The capelet is last, so it goes on over everything.
  assert.deepEqual(state.items.map(i=>i.title.split(' · ')[0]),['Cross-wrap top','Wrap skirt','Open-front capelet']);
  assert.deepEqual(state.items.map(i=>i.paperSize.sideCm),[18,20,18]);
  assert.deepEqual(s.wears,['skirt','top'],'She opens in the top and the skirt'); assert(Math.abs(s.capelet.midX-recipe.pieces[2].laid.x)<1e-6,'The capelet is laid beside her');
  // The skirt's waistband shows: just under its top edge, the skirt is the topmost paper.
  const waist = await page.evaluate(()=>{const b=paperCouture.pinboard,find=n=>b.groups.get(b.state.items.find(i=>i.title.startsWith(n)).id),sk=find('Wrap'),tp=find('Cross'),box=b.selection.box.clone().setFromObject(sk,true),y=box.max.y-.06;let both=0;
    for(let x=box.min.x;x<=box.max.x;x+=.02)if(b.decor.paperOver(x,y,sk)&&b.decor.paperOver(x,y,tp))both++;
    return {both,skirtAbove:sk.position.z>tp.position.z};});
  assert(waist.both>20&&waist.skirtAbove,'The top is tucked: where they overlap at the waist, the skirt is in front');
  // One bare twig, named for what it is, with nothing to read on it.
  assert.deepEqual(s.scenery,recipe.scenery); assert.equal((await heard('.pinboard-canvas')).description,'Pinned behind the dolls: Bare twig.');
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-scenery').evaluate(e=>e.open=true);
  assert.deepEqual(await heard('select[aria-label="Add scenery"] option[value="twig"]'),{name:'Bare twig',description:''}); assert(await page.locator('#pinboard-scenery-words').isHidden());
  await page.locator('.board-finish').evaluate(e=>e.open=false);
  await canvas().screenshot({path:path.join(out,'opened.png')});
  note('The First Plum Blossom opens asking "Where do you want the eye to find the flower?": one doll in the Oat linen top tucked into the Plum scatter skirt, the capelet laid beside her, and a bare twig on her other side.');

  await btn('Try the capelet on').click();
  assert.deepEqual((await look()).wears,['capelet','skirt','top']);
  assert.deepEqual((await board()).items.slice(0,2),opened.items.slice(0,2),'One-click fitting preserves the tuck and skirt position');
  assert.equal(await hasPaper(s.capelet.id,.09,.35),false);
  assert.equal(await hasPaper(s.capelet.id,.22,.35),true,'The capelet fronts lie on either side of the top');
  await btn('Undo').click(); assert.deepEqual(await board(),opened);
  // As it opens, she carries the top and the skirt. The capelet and the twig stay.
  let w = await walk(.25); assert.deepEqual(w.moved,['skirt','top']); assert.deepEqual(w.stayed,['capelet']); assert.deepEqual(w.scenery,recipe.scenery,'The twig stayed pinned');
  assert.match(w.text,/She moved with the 2 pieces she is wearing/); await btn('Undo').click(); assert.deepEqual(await board(),opened);
  // The wrap fronts expose card in the V. Moving the top aside restores the lining.
  assert.equal(await hasPaper(s.top.id,0,.65),false);
  assert.deepEqual(await page.evaluate(()=>{
    const d=paperCouture.pinboard.decor;
    const neck=d.guideAt(0,.72)==='one' && !d.visibleBackAt(d.ray);
    d.guideAt(0,.49);
    return [neck,d.visibleBackAt(d.ray)?.object.parent.userData.boardId];
  }),[true,s.top.id],'The card neck shows above the wrap lining, which stays visible on the chest');
  assert.equal(await hasPaper(s.top.id,-.22,.65),true);
  await drag({x:-.22,y:.65},{x:-1.22,y:.65});
  assert.equal(await hasPaper(s.top.id,-1,.65),true,'The flat wrap shows the middle of the same sheet again');
  await btn('Undo').click(); assert.deepEqual((await board()).items,opened.items);

  // Try the capelet on. She carries all three, and the twig still stays.
  s = await look(); await drag({x:s.capelet.midX,y:s.capelet.midY},{x:recipe.dolls.one.x,y:s.capelet.midY}); s = await look(); assert.deepEqual(s.wears,['capelet','skirt','top']);
  assert.equal(await hasPaper(s.capelet.id,.09,.35),false);
  assert.equal(await hasPaper(s.top.id,.09,.35),true,'The underlying top shows between the pink fronts');
  assert.equal(await hasPaper(s.capelet.id,.22,.35),true);
  await canvas().screenshot({path:path.join(out,'capelet-on.png')});
  w = await walk(.25); assert.deepEqual(w.moved,['capelet','skirt','top']); assert.deepEqual(w.stayed,[]); assert.deepEqual(w.scenery,recipe.scenery);
  assert.match(w.text,/She moved with the 3 pieces she is wearing/); await btn('Undo').click();
  // Photograph her dressed: the twig is in it, still bare, exactly as on screen.
  await page.locator('.board-finish').evaluate(e=>e.open=true); await btn('Photograph').click();
  const expected = await page.evaluate(()=>{const b=paperCouture.pinboard;b.selection.visible=false;b.renderer.setSize(b.layout.exportWidth,b.layout.exportHeight,false);b.renderer.render(b.scene,b.camera);return b.canvas.toDataURL('image/png')});
  const [download] = await Promise.all([page.waitForEvent('download',{timeout:120000}),btn('Save photograph').click()]); const file = path.join(out,'photograph.png'); await download.saveAs(file);
  assert.deepEqual(fs.readFileSync(file),Buffer.from(expected.split(',')[1],'base64')); await btn('Back to arranging').click();
  assert.deepEqual((await board()).appearance.scenery.map(p=>p.kind),['twig'],'Nothing was added to the twig by dressing her');
  const kept = await board(); await page.keyboard.press('Escape'); await page.reload(); await settle(); await page.getByRole('button',{name:/^View board/}).click();
  assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept))); assert.deepEqual((await look()).wears,['capelet','skirt','top']);
  // Pick up the pink front; the open centre belongs to the layer underneath.
  s = await look(); await drag({x:s.capelet.midX+.24,y:s.capelet.midY},{x:recipe.pieces[2].laid.x+.24,y:s.capelet.midY}); s = await look(); assert.deepEqual(s.wears,['skirt','top']);
  for (const width of [390,320]) { await page.setViewportSize({width,height:width===390?844:568}); assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width); }
  note('She carried the top and skirt as it opened, and all three pieces once the capelet was dragged on. The twig did not move and nothing was added to it. The saved photograph matched the screen byte for byte, a reload kept her dressed, and the capelet came off again. No sideways scroll at 390 or 320 px. No real phone.');
  assert.deepEqual(result.errors,[]); result.passed = true;
 } catch (error) { result.failure = String(error && error.stack || error); process.exitCode = 1; }
 finally { fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)); console.log(JSON.stringify({passed:!!result.passed,failure:result.failure,errors:result.errors},null,2)); await browser.close(); }
})();
