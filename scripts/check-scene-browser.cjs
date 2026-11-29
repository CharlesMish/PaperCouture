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
 const plain = state => ({...state,items:state.items.map(({id,...item})=>item)});
 const piece = (state,title) => state.items.find(i=>i.title.startsWith(title));
 const openScenes = () => page.locator('.board-scenes').evaluate(e=>e.open=true);
 try {
  // An empty board opens the scene in one click.
  await page.goto(base+'/'); await settle(); await page.getByRole('button',{name:/^View board \(0\//}).click();
  assert.equal((await board()).items.length,0); await page.locator('.board-scenes > summary').click();
  assert(await page.getByText(recipe.story,{exact:true}).isVisible()); assert(await page.locator('.board-scene-ask').isHidden());
  await btn(`Open ${recipe.title}`).click(); await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===4);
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
  note('On an empty board, one click opens Fish Market Saturday: Roomy cork, two dressed dolls where the recipe stands them, and the clutch in both their hands. It is saved like any board.');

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

  // Everything can be changed once it is open: it is an ordinary board.
  await btn(`Open ${recipe.title}`).click(); await btn('Replace current board').click(); await page.waitForFunction(x=>Math.abs(paperCouture.pinboard.state.appearance.guideTransforms.right.x-x)<1e-9,recipe.dolls.right.x);
  state = await board(); await page.getByLabel('Selected board piece',{exact:true}).selectOption(piece(state,'Envelope clutch').id); await btn('Remove selected').click();
  assert.equal((await board()).items.length,3); await btn('Undo').click(); assert.equal((await board()).items.length,4);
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
