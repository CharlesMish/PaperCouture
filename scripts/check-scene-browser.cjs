// Fresh contexts only. No personal profiles or existing saves.
// Opening a prepared scene on the pinboard. Works against the dev server or a
// production preview: BASE_URL=http://127.0.0.1:5199
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.scene-qa';
fs.mkdirSync(out, { recursive: true });
const recipe = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'scenes', 'fish-market-saturday.recipe.json'), 'utf8'));
const key = 'paper-couture.pinboard.v1';
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',hasTouch:true});
 const page = await context.newPage(), result = {base,checks:[],errors:[],physicalPhoneTested:false};
 const note = text => { console.log(text); result.checks.push(text); };
 page.setDefaultTimeout(60000); page.on('pageerror',e=>result.errors.push(String(e)));
 const btn = name => page.getByRole('button',{name,exact:true});
 const settle = () => page.waitForFunction(()=>window.paperCouture&&!paperCouture.controller.moving);
 const board = () => page.evaluate(()=>structuredClone(paperCouture.pinboard.state));
 const canvas = () => page.locator('.pinboard-canvas');
 const status = () => page.locator('.board-tools [role=status]').last().innerText();
 const screen = async (x,y) => { const r=await canvas().boundingBox(), l=await page.evaluate(()=>({width:paperCouture.pinboard.layout.width,height:paperCouture.pinboard.layout.height})); return {r,l,x:r.x+(x/l.width+.5)*r.width,y:r.y+(.5-y/l.height)*r.height}; };
 const head = async id => { const f=await page.evaluate(id=>{const s=paperCouture.pinboard.decor.guideInfo(id);return {x:s.pose.x,y:s.pose.y,scale:s.baseScale*s.pose.scale}},id); return screen(f.x,f.y+1.36*f.scale); };
 const step = async (id,dx) => { const from=await head(id), px=dx/from.l.width*from.r.width; await page.mouse.move(from.x,from.y); await page.mouse.down(); await page.mouse.move(from.x+px/2,from.y,{steps:3}); await page.mouse.move(from.x+px,from.y,{steps:4}); await page.mouse.up(); await page.waitForFunction(()=>!paperCouture.pinboard.drag); };
 const carries = id => page.evaluate(id=>{const b=paperCouture.pinboard;return b.dollCarry(id).items.map(i=>b.state.items.find(x=>x.id===i.id).title.split(' · ')[0]+(i.held?' (held)':'')).sort()},id);
 // Pieces and scenery get new ids each time a scene is opened; everything else must match.
 const plain = state => ({...state,items:state.items.map(({id,...item})=>item),...(state.appearance?.scenery?{appearance:{...state.appearance,scenery:state.appearance.scenery.map(({id,...piece})=>piece)}}:{})});
 const piece = (state,title) => state.items.find(i=>i.title.startsWith(title));
 const openScenes = () => page.locator('.board-scenes').evaluate(e=>e.open=true);
 try {
  // An empty board opens the scene in one click.
  await page.goto(new URL('?studio=1', base).href); await settle(); await page.getByRole('button',{name:/^View board \(0\//}).click();
  assert.equal((await board()).items.length,0);
  // A fresh board offers the scene on the board itself, in view without opening anything.
  const welcome = page.locator('.board-welcome'); assert(await welcome.isVisible()); assert(await page.locator('.board-scenes').isHidden());
  assert(await btn(`Open ${recipe.title}`).isVisible()); assert(await welcome.getByText(recipe.story,{exact:true}).isVisible());
  assert.equal(await btn(`Open ${recipe.title}`).count(),1,'One entry, not two');
  const stage = await canvas().boundingBox(), card = await welcome.boundingBox(), entry = await btn(`Open ${recipe.title}`).boundingBox();
  assert(card.x>=stage.x&&card.x+card.width<=stage.x+stage.width&&card.y>=stage.y&&card.y+card.height<=stage.y+stage.height,'The entry sits on the board');
  assert(entry.y+entry.height<=900&&entry.height>=40,'The button is in view and large enough to press');
  await page.screenshot({path:path.join(out,'fresh.png')});
  await btn(`Open ${recipe.title}`).click(); await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===4);
  assert(await welcome.isHidden(),'The entry leaves the board once something is on it'); assert(await page.locator('.board-scenes').isVisible());
  assert(await page.locator('.board-scene-ask').isHidden(),'An empty board is not asked about');
  let state = await board(); const opened = plain(state);
  assert.equal(state.format,'roomy'); assert.equal(state.appearance.guideStyle,'paper'); assert.equal(state.appearance.surface,'natural'); assert.equal(state.selected,null);
  for (const side of ['left','right']) assert.deepEqual(state.appearance.guideTransforms[side],{x:recipe.dolls[side].x,y:recipe.dolls[side].y,scale:1});
  assert(state.items.every(item=>/^[0-9a-f-]{36}$/.test(item.id)),'The pieces get ids of their own');
  assert.match(await status(),/Fish Market Saturday is open/); assert.doesNotMatch(await status(),/Undo brings your board back/);
  assert.deepEqual(plain(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key))),opened,'The scene is saved like any board');
  assert.deepEqual(await carries('left'),['Envelope clutch (held)','Fit-and-flare dress']);
  assert.deepEqual(await carries('right'),['Camp-collar shirt','Deep pleated skirt','Envelope clutch (held)']);
  await canvas().screenshot({path:path.join(out,'opened.png')});
  note('A fresh board shows Fish Market Saturday on the board itself. One click opens it: Roomy cork, two dressed dolls where the recipe stands them, and the clutch in both their hands. It is saved like any board.');

  // Pick one up and see whether her friend lets go. Reloading keeps whoever went home with the bag.
  await step('right',.36); state = await board();
  const went = state.appearance.guideTransforms.right.x-recipe.dolls.right.x; assert(went>.33,`She stepped away (${went})`);
  assert(Math.abs(piece(state,'Envelope clutch').x-piece(opened,'Envelope clutch').x-went)<1e-9,'The clutch went with her');
  assert.deepEqual(piece(state,'Fit-and-flare dress').x,piece(opened,'Fit-and-flare dress').x); assert.deepEqual(state.appearance.guideTransforms.left,opened.appearance.guideTransforms.left);
  assert.match(await status(),/2 pieces she is wearing and the Envelope clutch in her hand/);
  assert.deepEqual(await carries('left'),['Fit-and-flare dress'],'Her friend let go');
  await canvas().screenshot({path:path.join(out,'went-home-with-it.png')});
  const kept = await board(); await page.keyboard.press('Escape'); await page.reload(); await settle();
  await page.getByRole('button',{name:/^View board/}).click(); assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept)),'A reload brings back the doll who took it, where she went');
  assert.deepEqual(await carries('right'),['Camp-collar shirt','Deep pleated skirt','Envelope clutch (held)']);
  note('The fish-shirt doll stepped away and took the clutch; her friend let go and kept her dress; a reload brought back the same board.');

  // With an arrangement on the board, the scene asks first. Keeping changes nothing.
  await openScenes(); await btn(`Open ${recipe.title}`).click();
  assert(await page.locator('.board-scene-ask').isVisible()); assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept)),'Nothing changes until Replace is chosen');
  assert(await btn('Replace current board').evaluate(e=>e===document.activeElement),'Focus moves to the choice');
  await btn('Keep my board').click(); assert(await page.locator('.board-scene-ask').isHidden()); assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept)));
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),JSON.stringify(kept),'The saved board is untouched');
  assert.match(await status(),/Your board is unchanged/);
  // Replacing is one change, and one Undo brings the arrangement back.
  await btn(`Open ${recipe.title}`).click(); await btn('Replace current board').click();
  await page.waitForFunction(x=>Math.abs(paperCouture.pinboard.state.appearance.guideTransforms.right.x-x)<1e-9,recipe.dolls.right.x);
  assert.deepEqual(plain(await board()),opened,'The scene opens as it first did'); assert.match(await status(),/Undo brings your board back/);
  assert(await page.locator('.board-scene-ask').isHidden());
  await btn('Undo').click(); assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept)),'One Undo restores the board that was replaced');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),JSON.stringify(kept));
  note('With pieces on the board the scene asks first: Keep my board changes nothing, Replace current board is one change, and one Undo brings the arrangement back.');

  // Posed dolls with no garments are still someone's arrangement: the scene asks before replacing them.
  for (let i=0;i<4;i++) await btn('Remove selected').click().catch(async()=>{ const s=await board(); await page.getByLabel('Selected board piece',{exact:true}).selectOption(s.items[0].id); await btn('Remove selected').click(); });
  const dollsOnly = await board(); assert.equal(dollsOnly.items.length,0); assert.deepEqual(dollsOnly.appearance.figures,kept.appearance.figures);
  assert(await page.locator('.board-welcome').isHidden(),'A board of posed dolls is not offered as fresh'); assert(await page.locator('.board-scenes').isVisible());
  await openScenes(); await btn(`Open ${recipe.title}`).click();
  assert(await page.locator('.board-scene-ask').isVisible(),'Posed dolls with no clothes are asked about'); assert.deepEqual(await board(),JSON.parse(JSON.stringify(dollsOnly)));
  await btn('Keep my board').click(); assert.deepEqual(await board(),JSON.parse(JSON.stringify(dollsOnly)));
  note('With every garment removed and only the posed dolls left, the board is still treated as an arrangement: the scene asks, and Keep my board changes nothing.');

  // Scenery behind the dolls. Pick up either friend, carry off the clutch, and photograph with the crate exactly where it was pinned.
  await btn(`Open ${recipe.title}`).click(); await btn('Replace current board').click(); await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===4);
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-scenery > summary').click();
  // The scene comes with its market: a stall and a crate, pinned where the recipe says.
  state = await board(); assert.deepEqual(state.appearance.scenery.map(({kind,x,y})=>({kind,x,y})),recipe.scenery); const crate = state.appearance.scenery[1];
  // More can be pinned, and Undo takes it off again.
  await page.getByLabel('Add scenery',{exact:true}).selectOption('bunting'); assert.deepEqual((await board()).appearance.scenery.map(p=>p.kind),['stall','crate','bunting']);
  assert.match(await status(),/Bunting pinned behind the dolls/); await btn('Undo').click(); assert.equal((await board()).appearance.scenery.length,2);
  // Drag the crate by its top board, where neither paper nor a doll covers it.
  const grip = await screen(crate.x,crate.y+.19), to = {x:-.25,y:-1.55}, r = grip.r, l = grip.l;
  await page.mouse.move(grip.x,grip.y); await page.mouse.down(); await page.mouse.move(grip.x+(to.x-crate.x)/l.width*r.width/2,grip.y-(to.y-crate.y)/l.height*r.height/2,{steps:3});
  await page.mouse.move(grip.x+(to.x-crate.x)/l.width*r.width,grip.y-(to.y-crate.y)/l.height*r.height,{steps:4}); await page.mouse.up(); await page.waitForFunction(()=>!paperCouture.pinboard.drag);
  state = await board(); const pinned = state.appearance.scenery.map(p=>({...p}));
  assert(Math.abs(pinned[1].x-to.x)<.02&&Math.abs(pinned[1].y-to.y)<.02,`The crate went where it was dragged (${pinned[1].x}, ${pinned[1].y})`); assert.deepEqual(pinned[0],state.appearance.scenery[0]);
  assert.match(await status(),/Scenery pinned/); assert.deepEqual(state.items.map(i=>[i.x,i.y]),(await board()).items.map(i=>[i.x,i.y]));
  await page.getByLabel('Pin style',{exact:true}).selectOption('brass');
  const sceneryNow = async () => (await board()).appearance.scenery;
  // The first friend takes the clutch. The stall is behind her head, where she is picked up, and does not come.
  let before = await board(); await step('left',-.36); state = await board();
  assert(state.appearance.guideTransforms.left.x-before.appearance.guideTransforms.left.x<-.3); assert(Math.abs(piece(state,'Envelope clutch').x-piece(before,'Envelope clutch').x-(state.appearance.guideTransforms.left.x-before.appearance.guideTransforms.left.x))<1e-9,'She carried off the clutch');
  assert.deepEqual(await sceneryNow(),pinned,'The crate and stall stayed exactly where they were pinned');
  await btn('Undo').click();
  // Then the other friend takes it instead.
  before = await board(); await step('right',.36); state = await board();
  assert(Math.abs(piece(state,'Envelope clutch').x-piece(before,'Envelope clutch').x-(state.appearance.guideTransforms.right.x-before.appearance.guideTransforms.right.x))<1e-9&&state.appearance.guideTransforms.right.x-before.appearance.guideTransforms.right.x>.3,'Her friend carried off the clutch');
  assert.deepEqual(await sceneryNow(),pinned,'Scenery stayed pinned the second time too');
  assert.deepEqual(await page.evaluate(()=>{const b=paperCouture.pinboard;return b.state.appearance.scenery.map(p=>{const at=b.decor.sceneryInfo(p.id);return {x:at.x,y:at.y}})}),pinned.map(p=>({x:p.x,y:p.y})),'It is drawn where it is saved');
  // The photograph: scenery is in it, exactly as on screen.
  await btn('Photograph').click();
  assert(await page.evaluate(()=>{const b=paperCouture.pinboard;return b.state.appearance.scenery.every(p=>{const at=b.decor.sceneryInfo(p.id);return at.object.visible&&at.object.parent})}),'Scenery is in the photograph');
  const expected = await page.evaluate(()=>{const b=paperCouture.pinboard;b.selection.visible=false;b.renderer.setSize(b.layout.exportWidth,b.layout.exportHeight,false);b.renderer.render(b.scene,b.camera);return b.canvas.toDataURL('image/png')});
  const [download] = await Promise.all([page.waitForEvent('download',{timeout:120000}),btn('Save photograph').click()]); const file = path.join(out,'photograph.png'); await download.saveAs(file);
  assert.deepEqual(fs.readFileSync(file),Buffer.from(expected.split(',')[1],'base64'),'The saved photograph is the scene on screen'); await btn('Back to arranging').click();
  assert.deepEqual(await sceneryNow(),pinned);
  // A reload keeps the scenery, the friend who left, and the clutch she took.
  const told = await board(); await page.keyboard.press('Escape'); await page.reload(); await settle(); await page.getByRole('button',{name:/^View board/}).click();
  assert.deepEqual(await board(),JSON.parse(JSON.stringify(told))); assert.deepEqual(await sceneryNow(),pinned);
  await canvas().screenshot({path:path.join(out,'scenery.png')});
  // Without a pointer: choose a piece, nudge it, remove it, and Undo brings it back.
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-scenery').evaluate(e=>e.open=true);
  await page.getByLabel('Scenery piece',{exact:true}).selectOption(pinned[1].id); await btn('Scenery right').click(); await btn('Scenery up').click();
  let moved = (await sceneryNow())[1]; assert(Math.abs(moved.x-pinned[1].x-.08)<1e-9&&Math.abs(moved.y-pinned[1].y-.08)<1e-9);
  await btn('Remove scenery').click(); assert.deepEqual((await sceneryNow()).map(p=>p.kind),['stall']); await btn('Undo').click(); await btn('Undo').click(); await btn('Undo').click();
  assert.deepEqual(await sceneryNow(),pinned);
  note('With the scene\'s stall and crate pinned behind them, each friend in turn was picked up and carried off the clutch; the scenery did not move, the saved photograph matched the screen byte for byte, and a reload kept it all. Scenery can also be chosen, nudged and removed from the controls.');

  // Everything can be changed once it is open: it is an ordinary board.
  await openScenes(); await btn(`Open ${recipe.title}`).click(); await btn('Replace current board').click(); await page.waitForFunction(x=>Math.abs(paperCouture.pinboard.state.appearance.guideTransforms.right.x-x)<1e-9,recipe.dolls.right.x);
  state = await board(); await page.getByLabel('Selected board piece',{exact:true}).selectOption(piece(state,'Envelope clutch').id); await btn('Remove selected').click();
  assert.equal((await board()).items.length,3); await btn('Undo').click(); assert.equal((await board()).items.length,4);
  // Changing the surface used to delete the entire finish, including both dolls and the stall.
  const arranged = await board();
  const finishTools = page.locator('.board-finish');
  await finishTools.evaluate(details => { details.open = true; });
  const surface = page.getByLabel('Board surface', {exact:true});
  const background = page.getByLabel('Pinboard background', {exact:true});
  await surface.selectOption('original');
  assert(await background.isVisible());
  await background.selectOption('Slate');
  await page.reload(); await settle(); await page.getByRole('button',{name:/^View board/}).click();
  await finishTools.evaluate(details => { details.open = true; });
  assert.equal(await surface.inputValue(), 'original');
  assert.equal(await background.inputValue(), 'Slate');
  assert.deepEqual(await carries('left'), ['Envelope clutch (held)','Fit-and-flare dress']);
  assert.deepEqual(await carries('right'), ['Camp-collar shirt','Deep pleated skirt','Envelope clutch (held)']);
  assert(await page.evaluate(() => {
    const b = paperCouture.pinboard;
    return b.state.appearance.scenery.every(piece => !!b.decor.sceneryInfo(piece.id));
  }), 'Both dolls and scenery are still drawn on the original backing');
  await surface.selectOption('natural');
  assert(await background.isHidden());
  assert.deepEqual(await board(), {...arranged, background:'Slate'}, 'Switching back to cork preserves the whole arrangement');
  await btn('Undo').click();
  assert.equal(await surface.inputValue(), 'original');
  note('Switching to Original board keeps both dressed dolls, the clutch, and the stall. The original background colour persists through reload and a round trip to cork.');

  for (const width of [390,320]) {
    await page.setViewportSize({width,height:width===390?844:568}); await openScenes();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width); assert.equal(await page.locator('.board-tools').evaluate(e=>e.scrollWidth-e.clientWidth),0);
  }
  await page.locator('.board-scenes').scrollIntoViewIfNeeded(); await page.screenshot({path:path.join(out,'phone-320.png')});
  note('The opened scene is an ordinary board: a piece can be removed and restored. At 390 and 320 px the scene list causes no sideways scroll. No real phone.');
  assert.deepEqual(result.errors,[]); result.passed = true;
 } catch (error) { result.failure = String(error && error.stack || error); process.exitCode = 1; }
 finally { fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)); console.log(JSON.stringify({passed:!!result.passed,failure:result.failure,errors:result.errors},null,2)); await browser.close(); }
})();
