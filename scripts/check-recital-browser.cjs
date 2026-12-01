// Fresh contexts only. No personal profiles or existing saves.
// Before the Recital: one doll, a gown, a coat laid out and a ticket. Try all three
// looks with real drags, pick her up each time, and she carries exactly what she is
// dressed in. Works against the dev server or a production preview: BASE_URL=http://127.0.0.1:5199
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.recital-qa';
fs.mkdirSync(out, { recursive: true });
const recipe = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', 'before-the-recital.recipe.json'), 'utf8'));
const key = 'paper-couture.pinboard.v1';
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
 // The name and description the browser itself computes for an element, as assistive technology receives them.
 const heard = async selector => { const cdp = await context.newCDPSession(page); const {result} = await cdp.send('Runtime.evaluate',{expression:`document.querySelector(${JSON.stringify(selector)})`});
   const {nodes} = await cdp.send('Accessibility.getPartialAXTree',{objectId:result.objectId,fetchRelatives:false}); await cdp.detach(); return {name:nodes[0].name?.value??'',description:nodes[0].description?.value??''}; };
 const px = async (x,y) => { const r=await canvas().boundingBox(), l=await page.evaluate(()=>({w:paperCouture.pinboard.layout.width,h:paperCouture.pinboard.layout.height})); return {x:r.x+(x/l.w+.5)*r.width,y:r.y+(.5-y/l.h)*r.height}; };
 const drag = async (from,to) => { const a=await px(from.x,from.y), z=await px(to.x,to.y); await page.mouse.move(a.x,a.y); await page.mouse.down(); await page.mouse.move((a.x+z.x)/2,(a.y+z.y)/2,{steps:3}); await page.mouse.move(z.x,z.y,{steps:4}); await page.mouse.up(); await page.waitForFunction(()=>!paperCouture.pinboard.drag); };
 // Each garment by name: where it is, its extent, and whether she would carry it.
 const look = () => page.evaluate(()=>{const b=paperCouture.pinboard,out={};for(const i of b.state.items){const x=b.selection.box.clone().setFromObject(b.groups.get(i.id),true);out[i.title.startsWith('One')?'gown':'coat']={id:i.id,x:i.x,y:i.y,midX:(x.min.x+x.max.x)/2,minY:x.min.y,maxY:x.max.y};}
   out.wears=b.dollCarry('one').items.map(c=>b.state.items.find(i=>i.id===c.id).title.startsWith('One')?'gown':'coat').sort();out.doll={...b.decor.guideInfo('one').pose};out.scenery=b.state.appearance.scenery.map(({kind,x,y})=>({kind,x,y}));return out;});
 const head = async () => { const d=(await look()).doll; return {x:d.x,y:d.y+1.36}; };
 // Pick her up by a point of her card, walk her, and say what moved with her.
 const walk = async (from,dx) => { const before=await look(); await drag(from,{x:from.x+dx,y:from.y}); const after=await look(), went=after.doll.x-before.doll.x; assert(Math.abs(went-dx)<.03,`She walked ${went}`);
   return {went,moved:['gown','coat'].filter(n=>Math.abs(after[n].x-before[n].x-went)<1e-9).sort(),stayed:['gown','coat'].filter(n=>after[n].x===before[n].x&&after[n].y===before[n].y).sort(),scenery:after.scenery,text:await status()}; };
 try {
  // A fresh board offers every scene on the board itself.
  await page.goto(new URL('?studio=1', base).href); await settle(); await page.getByRole('button',{name:/^View board \(0\//}).click();
  const welcome = page.locator('.board-welcome'); assert(await welcome.isVisible());
  for (const title of ['Fish Market Saturday',recipe.title,'The First Plum Blossom','At the Print Fair','First Tracks','A Little Rain']) { const b=await btn(`Open ${title}`).boundingBox(); assert(b&&b.y+b.height<=900&&b.height>=36,`${title} can be opened from the board`); }
  assert(await welcome.getByText('What will she wear tonight?',{exact:true}).isVisible());
  await btn(`Open ${recipe.title}`).click(); await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===2);
  let state = await board(), s = await look();
  // The opening asks the question.
  assert.match(await status(),/^Before the Recital is open\. What will she wear tonight\? /);
  assert.equal(state.format,'roomy'); assert.equal(state.appearance.guide,'one'); assert.equal(state.appearance.guideStyle,'paper'); assert.equal(state.appearance.surface,'natural');
  assert.deepEqual(state.appearance.guideTransforms,{one:{x:recipe.dolls.one.x,y:recipe.dolls.one.y,scale:1}}); assert.deepEqual(state.appearance.figures.one,{hair:'bun',head:6,left:22,right:22});
  assert.deepEqual(s.scenery,recipe.scenery); assert.deepEqual(state.items.map(i=>i.title.split(' · ')[0]),['One-shoulder gown','Coat-dress, printed'],'The gown is pinned first, so the coat goes on over it');
  assert.deepEqual(s.wears,['gown'],'She opens in the gown'); assert(Math.abs(s.coat.midX-recipe.pieces[1].laid.x)<1e-6,'The coat is laid out to her right');
  // The ticket is drawn with its words, in the cork above the spare outfit.
  const ticket = await page.evaluate(()=>{const b=paperCouture.pinboard,p=b.state.appearance.scenery[0],at=b.decor.sceneryInfo(p.id),box=b.selection.box.clone().setFromObject(at.object,true),mesh=at.object.children[0];return {minY:box.min.y,minX:box.min.x,maxX:box.max.x,face:!!mesh.material.map&&mesh.material.map.image.width>0,pin:!!at.pin}});
  assert(ticket.face,'The ticket has its printed face'); assert(ticket.pin,'The ticket is pinned'); assert(ticket.minY>s.coat.maxY,'The ticket is above the spare outfit');
  await canvas().screenshot({path:path.join(out,'opened.png')});
  // What the ticket says is not only drawn. The board is described by it, and the picker names the piece and says its words.
  const described = await heard('.pinboard-canvas'); assert.equal(described.description,'Pinned behind the dolls: Recital ticket, which reads “Evening recital. Admit one.”');
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-scenery').evaluate(e=>e.open=true);
  assert.deepEqual(await heard('select[aria-label="Add scenery"] option[value="ticket"]'),{name:'Recital ticket',description:'Evening recital. Admit one.'});
  assert.deepEqual(await page.getByLabel('Scenery piece',{exact:true}).locator('option').evaluateAll(o=>o.map(e=>[e.textContent,e.title])),[['Recital ticket','Evening recital. Admit one.']]);
  assert.equal(await page.locator('#pinboard-scenery-words').innerText(),'Recital ticket reads: Evening recital. Admit one.');
  assert.equal((await heard('select[aria-label="Scenery piece"]')).description,'Recital ticket reads: Evening recital. Admit one.');
  assert.equal((await heard('select[aria-label="Add scenery"] option[value="crate"]')).description,'','A piece with no words has no description');
  await page.locator('.board-finish').evaluate(e=>e.open=false);
  note('A fresh board offers every scene. Before the Recital opens asking "What will she wear tonight?": one doll in the gown, the coat-dress laid out to her right, and a printed ticket pinned in the cork above it. The picker calls it Recital ticket, and the browser reports "Evening recital. Admit one." as its description and as part of the board\'s.');
  const opened = await board(), laid = recipe.pieces[1].laid.x, doll = recipe.dolls.one;

  // Look one: the gown. Pick her up and she carries the gown, and only the gown.
  let w = await walk(await head(),-.25); assert.deepEqual(w.moved,['gown']); assert.deepEqual(w.stayed,['coat']); assert.deepEqual(w.scenery,recipe.scenery,'The ticket stayed pinned');
  assert.match(w.text,/She moved with the piece she is wearing/); await btn('Undo').click(); assert.deepEqual(await board(),opened);

  // Look two: put the coat on over the gown. She carries both.
  s = await look(); await drag({x:s.coat.x,y:s.coat.y-.3},{x:doll.x,y:s.coat.y-.3}); s = await look(); assert.deepEqual(s.wears,['coat','gown']);
  await canvas().screenshot({path:path.join(out,'coat-over-gown.png')});
  w = await walk(await head(),-.25); assert.deepEqual(w.moved,['coat','gown']); assert.deepEqual(w.stayed,[]); assert.deepEqual(w.scenery,recipe.scenery);
  assert.match(w.text,/She moved with the 2 pieces she is wearing/); await btn('Undo').click();

  // Look three: take the gown off by the hem that shows below the coat, and lay it where the coat was. She carries the coat alone.
  const hem = await page.evaluate(()=>{const b=paperCouture.pinboard,find=n=>b.groups.get(b.state.items.find(i=>i.title.startsWith(n)).id),g=find('One'),c=find('Coat'),box=b.selection.box.clone().setFromObject(g,true);
    for(let y=box.min.y+.08;y<=box.max.y;y+=.03){const xs=[];for(let x=box.min.x;x<=box.max.x;x+=.03)if(b.decor.paperOver(x,y,g)&&!b.decor.paperOver(x,y,c))xs.push(x);if(xs.length>8)return {x:xs[Math.floor(xs.length/2)],y,depth:b.selection.box.clone().setFromObject(c,true).min.y-box.min.y};}});
  assert(hem&&hem.depth>.25,'The gown shows a hem below the coat'); const both = await look();
  await drag(hem,{x:hem.x+(laid-both.gown.midX),y:hem.y}); s = await look();
  assert.deepEqual(s.wears,['coat']); assert(Math.abs(s.gown.midX-laid)<.03,'The gown is laid where the coat was'); assert.deepEqual([s.coat.x,s.coat.y],[both.coat.x,both.coat.y],'Pulling the gown out left the coat on her');
  await canvas().screenshot({path:path.join(out,'coat.png')});
  // Her hand shows below the sleeve; pick her up by it this time.
  const hand = await page.evaluate(()=>{const b=paperCouture.pinboard,h=b.decor.guideHands('one')[0];return {x:h.x,y:h.y,bare:![...b.groups.values()].some(g=>b.decor.paperOver(h.x,h.y,g))&&b.decor.guideAt(h.x,h.y)==='one'}});
  assert(hand.bare,'A hand shows below the coat\'s sleeve');
  w = await walk(hand,-.25); assert.deepEqual(w.moved,['coat']); assert.deepEqual(w.stayed,['gown']); assert.deepEqual(w.scenery,recipe.scenery);
  assert.match(w.text,/She moved with the piece she is wearing/); await btn('Undo').click();
  note('All three looks, by dragging on the board. In the gown she carried the gown and left the coat. With the coat on over it she carried both. With the gown pulled out by its hem and laid down she carried the coat alone and left the gown. The ticket never moved.');

  // The photograph keeps the ticket, exactly as on screen. A reload keeps the look she was left in.
  await page.locator('.board-finish').evaluate(e=>e.open=true); await btn('Photograph').click();
  const expected = await page.evaluate(()=>{const b=paperCouture.pinboard;b.selection.visible=false;b.renderer.setSize(b.layout.exportWidth,b.layout.exportHeight,false);b.renderer.render(b.scene,b.camera);return b.canvas.toDataURL('image/png')});
  const [download] = await Promise.all([page.waitForEvent('download',{timeout:120000}),btn('Save photograph').click()]); const file = path.join(out,'photograph.png'); await download.saveAs(file);
  assert.deepEqual(fs.readFileSync(file),Buffer.from(expected.split(',')[1],'base64')); await btn('Back to arranging').click();
  const kept = await board(); await page.keyboard.press('Escape'); await page.reload(); await settle(); await page.getByRole('button',{name:/^View board/}).click();
  assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept))); assert.deepEqual((await look()).wears,['coat'],'After a reload she is still in the coat');
  assert(await page.evaluate(()=>{const b=paperCouture.pinboard,at=b.decor.sceneryInfo(b.state.appearance.scenery[0].id);return !!at.object.children[0].material.map}),'The ticket is printed again after a reload');

  // And back to the gown: it slides under the coat, and the coat lifts off by its collar.
  s = await look(); await drag({x:s.gown.x,y:s.gown.y-.5},{x:doll.x,y:s.gown.y-.5}); s = await look(); assert.deepEqual(s.wears,['coat','gown']);
  const lapel = {x:s.coat.x-.38,y:s.coat.y+.55}, inGown = {...s.gown};
  // The centre between the open lapels now exposes the gown. Pick up the coat
  // by its actual left lapel and set it down with its centre in the spare place.
  const grip = await page.evaluate(({x,y})=>{
    const b=paperCouture.pinboard, clothes=b.state.items, coat=b.groups.get(clothes.find(i=>i.title.startsWith('Coat')).id);
    return {lapel:b.decor.paperOver(x,y,coat), opening:b.decor.paperOver(coat.position.x,y,coat)};
  },lapel);
  assert.deepEqual(grip,{lapel:true,opening:false},'The lapel is coat paper, with the gown visible in the opening beside it');
  await drag(lapel,{x:lapel.x+laid-s.coat.midX,y:lapel.y}); s = await look(); assert.deepEqual(s.wears,['gown']);
  assert(Math.abs(s.coat.midX-laid)<.03,'Lifting the lapel lays the coat in the spare place'); assert.deepEqual(s.gown,inGown,'The gown stays exactly where it was');
  // It is someone's arrangement now: opening a scene asks first.
  await page.locator('.board-scenes').evaluate(e=>e.open=true); await btn(`Open ${recipe.title}`).click(); assert(await page.locator('.board-scene-ask').isVisible()); await btn('Keep my board').click();
  // A ticket can be pinned on any board from the scenery list.
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-scenery').evaluate(e=>e.open=true);
  await page.getByLabel('Add scenery',{exact:true}).selectOption('ticket'); assert.deepEqual((await board()).appearance.scenery.map(p=>p.kind),['ticket','ticket']);
  assert.match(await status(),/^Recital ticket pinned behind the dolls\. It reads: Evening recital\. Admit one\. /); assert.deepEqual(await page.getByLabel('Scenery piece',{exact:true}).locator('option').allInnerTexts(),['Recital ticket 1','Recital ticket 2']); await btn('Undo').click();
  for (const width of [390,320]) { await page.setViewportSize({width,height:width===390?844:568}); assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width); }
  note('The saved photograph matched the screen byte for byte with the ticket in it; a reload kept her in the coat; the gown went back on under the coat and the coat lifted off; the board is then treated as an arrangement. No sideways scroll at 390 or 320 px.');

  // On the narrowest phone a fresh board still shows every scene inside the board.
  const phone = await browser.newContext({viewport:{width:320,height:568},reducedMotion:'reduce',hasTouch:true}), small = await phone.newPage(); small.setDefaultTimeout(60000);
  await small.goto(new URL('?studio=1', base).href); await small.waitForFunction(()=>window.paperCouture&&!paperCouture.controller.moving); await small.getByRole('button',{name:/^View board \(0\//}).click();
  const stage = await small.locator('.pinboard-canvas').boundingBox(), card = await small.locator('.board-welcome').boundingBox();
  assert(card.y>=stage.y&&card.y+card.height<=stage.y+stage.height&&card.x>=stage.x&&card.x+card.width<=stage.x+stage.width,'The entry stays on the board at 320 px');
  for (const title of ['Fish Market Saturday',recipe.title,'The First Plum Blossom','At the Print Fair','First Tracks','A Little Rain']) { const b=await small.getByRole('button',{name:`Open ${title}`,exact:true}).boundingBox(); assert(b&&b.height>=36&&b.y>=card.y&&b.y+b.height<=card.y+card.height); }
  await small.screenshot({path:path.join(out,'fresh-320.png')});
  await small.getByRole('button',{name:`Open ${recipe.title}`,exact:true}).tap(); await small.waitForFunction(()=>paperCouture.pinboard.state.items.length===2);
  assert.equal(await small.evaluate(()=>document.documentElement.scrollWidth),320); await phone.close();
  note('At 320 px wide a fresh board shows all six scenes inside the board with buttons large enough to press, and a tap opens the recital. Emulated touch only; no real phone.');
  assert.deepEqual(result.errors,[]); result.passed = true;
 } catch (error) { result.failure = String(error && error.stack || error); process.exitCode = 1; }
 finally { fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)); console.log(JSON.stringify({passed:!!result.passed,failure:result.failure,errors:result.errors},null,2)); await browser.close(); }
})();
