// Fresh contexts only. No personal profiles or existing saves.
// The paper figure on the pinboard: pick her up and her clothes come with her.
// Works against the dev server or a production preview: BASE_URL=http://127.0.0.1:5199
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.paper-figure-qa';
fs.mkdirSync(out, { recursive: true });
const key = 'paper-couture.pinboard.v1';
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const context = await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',hasTouch:true,acceptDownloads:true});
 const page = await context.newPage(), result = {base,checks:[],errors:[],physicalPhoneTested:false};
 const note = text => { console.log(text); result.checks.push(text); };
 page.setDefaultTimeout(60000); page.on('pageerror',e=>result.errors.push(String(e)));
 const btn = name => page.getByRole('button',{name,exact:true});
 const settle = () => page.waitForFunction(()=>window.paperCouture&&!paperCouture.controller.moving&&paperCouture.view.t===paperCouture.view.target&&!paperCouture.displayCam.glide);
 const board = () => page.evaluate(()=>structuredClone(paperCouture.pinboard.state));
 const saved = () => page.evaluate(k=>localStorage.getItem(k),key);
 const nudge = async (name,n) => {for(let i=0;i<n;i++)await btn(name).click();};
 const choose = (label,value) => page.getByLabel(label,{exact:true}).selectOption(value);
 const pinLook = async query => { await page.goto(base+'/?'+query+'&step=99&view=display'); await settle(); assert(await page.evaluate(()=>paperCouture.controller.finished)); await btn('Pinboard').click(); await btn('Pin current piece').click(); };
 const canvas = () => page.locator('.pinboard-canvas');
 const layout = () => page.evaluate(()=>{const b=paperCouture.pinboard;return {width:b.layout.width,height:b.layout.height}});
 // Where a point of the board is on screen.
 const screen = async (x,y) => { const r=await canvas().boundingBox(), l=await layout(); return {x:r.x+(x/l.width+.5)*r.width,y:r.y+(.5-y/l.height)*r.height}; };
 const figure = id => page.evaluate(id=>{const s=paperCouture.pinboard.decor.guideInfo(id);return s&&{pose:{...s.pose},scale:s.baseScale*s.pose.scale}},id);
 const head = async id => { const f=await figure(id); return screen(f.pose.x,f.pose.y+1.36*f.scale); };
 const drag = async (from,dx,dy) => { const l=await layout(), r=await canvas().boundingBox(); await page.mouse.move(from.x,from.y); await page.mouse.down(); await page.mouse.move(from.x+dx/l.width*r.width/2,from.y-dy/l.height*r.height/2,{steps:3}); await page.mouse.move(from.x+dx/l.width*r.width,from.y-dy/l.height*r.height,{steps:4}); await page.mouse.up(); await page.waitForFunction(()=>!paperCouture.pinboard.drag); };
 const offsets = (state,id) => { const g=state.appearance.guideTransforms?.[id]; return state.items.map(i=>[i.x-g.x,i.y-g.y]); };
 const close = (a,b,eps=1e-9) => Math.abs(a-b)<=eps;
 const boxOf = id => page.evaluate(id=>{const b=paperCouture.pinboard,x=b.selection.box.clone().setFromObject(b.groups.get(id),true);return {minX:x.min.x,maxX:x.max.x,minY:x.min.y,maxY:x.max.y,x:(x.min.x+x.max.x)/2,y:(x.min.y+x.max.y)/2}},id);
 const carries = id => page.evaluate(id=>paperCouture.pinboard.dollCarry(id).items.map(i=>({id:i.id,held:!!i.held})),id);
 const hands = id => page.evaluate(id=>paperCouture.pinboard.decor.guideHands(id),id);
 const region = id => page.evaluate(id=>{const r=paperCouture.pinboard.decor.guideRegion(id);return {minX:r.min.x,maxX:r.max.x,minY:r.min.y,maxY:r.max.y}},id);
 const overlap = (a,b) => Math.max(0,Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX))*Math.max(0,Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY));
 // Drag a piece by its middle until its middle is at a board point.
 const pieceTo = async (id,x,y) => { const at=await boxOf(id); await drag(await screen(at.x,at.y),x-at.x,y-at.y); };
 const item = (state,id) => state.items.find(i=>i.id===id);
 const onBoard = () => page.evaluate(()=>{const b=paperCouture.pinboard,l=b.layout,m=.08;const boxes=[...b.groups.values()].map(g=>b.selection.box.clone().setFromObject(g,true));return boxes.every(x=>x.min.x>=-l.width/2+m-1e-6&&x.max.x<=l.width/2-m+1e-6&&x.min.y>=-l.height/2+m-1e-6&&x.max.y<=l.height/2-m+1e-6)});
 try {
  // An earlier board with the outline guide: nothing about it may change.
  await pinLook('design=pleats&paper=sardine-run&turn=1&square=24&pleats=deep');
  await page.keyboard.press('Escape');
  await pinLook('design=camp-shirt&paper=sardine-run&turn=0&square=21.6');
  let state = await board(); assert.equal(state.items.length,2); const [skirt,shirt] = state.items.map(i=>i.id);
  await choose('Selected board piece',skirt); await nudge('Move down',9);
  await choose('Selected board piece',shirt); await nudge('Move left',2); await nudge('Move up',7);
  await page.locator('.board-finish > summary').click();
  await choose('Board surface','natural'); await choose('Figure guide','one');
  const outlineSave = await saved(); assert(!/guideStyle|figures/.test(outlineSave),'An outline board stores nothing new');
  assert.equal(await page.getByLabel('Figure guide style',{exact:true}).inputValue(),'outline');
  await page.locator('.board-guide-adjust > summary').click();
  assert(await page.locator('.board-figure-tools').isHidden(),'Pose controls belong to the paper figure only');
  await btn('Move guide').click(); const beforeOutline = await board(); await canvas().focus(); await page.keyboard.press('ArrowRight');
  state = await board(); assert.deepEqual(state.items,beforeOutline.items,'With the outline, clothes stay in place');
  assert(close(state.appearance.guideTransforms.one.x,.08)); await btn('Undo').click(); assert(await btn('Move guide').isVisible(), 'Undo ends guide placement');
  note('Outline guide unchanged: nothing new is stored, pose controls are hidden, and moving the guide leaves the clothes where they are.');

  // The paper figure, dressed.
  await choose('Figure guide style','paper');
  state = await board(); assert.equal(state.appearance.guideStyle,'paper'); assert.equal(state.appearance.guideInPhoto,true);
  assert.deepEqual(state.items,beforeOutline.items,'Changing the guide style moves no paper');
  assert(await page.evaluate(()=>paperCouture.pinboard.decor.paperFigures));
  assert(await page.locator('.board-figure-tools').isVisible());
  // Everyday words while she is a doll; the outline keeps its own.
  for (const name of ['Move doll','Reset doll','Doll left','Doll right','Doll up','Doll down']) assert(await btn(name).isVisible(),`${name} is offered`);
  assert.equal(await btn('Move guide').count(),0); assert.equal(await page.locator('.board-guide-adjust > summary').innerText(),'Adjust dolls');
  assert(await page.getByText('Keep doll in photograph',{exact:true}).isVisible());
  await canvas().screenshot({path:path.join(out,'dressed.png')});
  const worn = await page.evaluate(()=>paperCouture.pinboard.dollCarry('one').items.map(i=>i.id));
  assert.deepEqual(worn.sort(),[skirt,shirt].sort(),'She is wearing the shirt and the skirt');

  // Pick her up by the head: everything travels together, and Undo is one step.
  const before = await board();
  await drag(await head('one'),.5,-.2);
  state = await board(); const pose = state.appearance.guideTransforms.one;
  assert(close(pose.x,.5,.02)&&close(pose.y,-.2,.02),`She followed the pointer (${pose.x}, ${pose.y})`);
  for (const [i,item] of state.items.entries()) { assert(close(item.x-before.items[i].x,pose.x)); assert(close(item.y-before.items[i].y,pose.y)); }
  assert.equal(JSON.parse(await saved()).appearance.guideTransforms.one.x,pose.x,'The move is saved');
  assert.match(await page.locator('.board-tools [role=status]').last().innerText(),/2 pieces she is wearing/);
  await canvas().screenshot({path:path.join(out,'moved-as-one.png')});
  await btn('Undo').click(); assert.deepEqual(await board(),before,'Undo puts the whole doll back');
  note('Picked up by the head, she and both pieces move by one amount; one Undo restores all three; the move is saved.');

  // A dressed doll can be adjusted underneath her papers. Choosing a
  // movement mode is a tool setting, so Undo still returns the previous pose.
  await choose('Doll movement','doll');
  await page.getByLabel('Guide size',{exact:true}).fill('107');
  assert.deepEqual((await board()).items,before.items,'Resizing a dressed doll leaves all papers in place');
  const fitted = await board();
  await drag(await head('one'),.24,.08);
  assert.deepEqual((await board()).items,before.items,'The head can be dragged out from beneath clothes');
  assert(close((await figure('one')).pose.x,.24,.02));
  await btn('Undo').click(); assert.deepEqual(await board(),fitted);
  await btn('Move doll').click(); await canvas().focus(); await page.keyboard.press('ArrowRight');
  assert(close((await figure('one')).pose.x,.08)); assert.deepEqual((await board()).items,before.items);
  await btn('Reset doll').click(); assert.deepEqual(await board(),before);
  await btn('Done moving doll').click();
  await choose('Doll movement','outfit');
  note('Doll only lets her slide under clothes by pointer or keyboard. Resizing changes the doll, Reset leaves the paper in place, and Undo restores the previous fit.');

  // At the edge the doll stays rigid and nothing leaves the board.
  await drag(await head('one'),3,.4); state = await board();
  const edge = state.appearance.guideTransforms.one, apart = offsets(state,'one'), start = before.items.map(i=>[i.x,i.y]);
  for (const [i,[ox,oy]] of apart.entries()) { assert(close(ox,start[i][0])); assert(close(oy,start[i][1])); }
  assert(edge.x>0&&edge.x<3,'The edge stopped her'); assert(await onBoard(),'No paper left the board');
  await btn('Undo').click(); assert.deepEqual(await board(),before);
  note(`Dragged past the edge she stopped at x ${edge.x.toFixed(3)} with her clothes exactly where they were on her; nothing left the board.`);

  // A cancelled drag changes nothing.
  const h = await head('one'); await page.mouse.move(h.x,h.y); await page.mouse.down(); await page.mouse.move(h.x+60,h.y+10,{steps:4});
  await page.waitForFunction(()=>paperCouture.pinboard.drag?.moved); assert.notDeepEqual((await board()).items,before.items);
  await page.evaluate(()=>paperCouture.pinboard.finishDrag(false)); await page.mouse.up();
  assert.deepEqual(await board(),before,'A cancelled move restores the doll and her clothes');

  // Paper under the pointer is still the paper's: dragging the shirt moves only the shirt.
  const shirtAt = await screen(before.items[1].x,before.items[1].y); await drag(shirtAt,.2,0); state = await board();
  assert.equal(state.appearance.guideTransforms,undefined); assert.deepEqual(state.items[0],before.items[0]); assert(close(state.items[1].x-before.items[1].x,.2,.02));
  await btn('Undo').click();
  // A piece taken off her stays behind. Roomy gives the room to set one aside.
  await page.getByLabel('Board size',{exact:true}).selectOption('roomy');
  await drag(await screen(before.items[0].x,before.items[0].y-.5),1.5,-.6); const apartState = await board();
  assert(apartState.items[0].x>1.3,'The skirt is set aside');
  assert.deepEqual(await page.evaluate(()=>paperCouture.pinboard.dollCarry('one').items.map(i=>i.id)),[shirt],'Only the shirt is still on her');
  await drag(await head('one'),-.6,0); state = await board();
  assert.deepEqual(state.items[0],apartState.items[0],'The skirt set aside did not move'); assert(close(state.items[1].x-apartState.items[1].x,state.appearance.guideTransforms.one.x));
  // Lay the skirt over her hand and she holds it: it comes along again.
  await btn('Undo').click(); await drag(await screen(apartState.items[0].x,apartState.items[0].y-.5),0,.6);
  assert.equal(await page.evaluate(()=>paperCouture.pinboard.dollCarry('one').items.length),2,'A piece over her hand is held');
  await btn('Undo').click(); await btn('Undo').click(); await btn('Undo').click(); assert.deepEqual(await board(),before);
  note('Dragging paper still moves only that paper; a piece set aside is left behind when she moves, and one laid over her hand comes along.');

  // Keyboard: Move guide and the arrow keys carry her clothes too.
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-guide-adjust').evaluate(e=>e.open=true);
  await btn('Move doll').click(); await canvas().focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowUp');
  state = await board(); assert(close(state.appearance.guideTransforms.one.x,-.08)&&close(state.appearance.guideTransforms.one.y,.08));
  for (const [i,item] of state.items.entries()) { assert(close(item.x-before.items[i].x,-.08)); assert(close(item.y-before.items[i].y,.08)); }
  await btn('Reset doll').click(); state = await board(); assert.deepEqual(state.items,before.items,'Reset doll brings her clothes home with her'); assert.equal(state.appearance.guideTransforms,undefined);
  await btn('Done moving doll').click();
  note('Move doll with the arrow keys carries her clothes; Reset doll brings them home with her.');

  // Pose and hair. One Undo step per change, and the pose never moves the doll.
  const posed = await board();
  await page.getByLabel('Figure head tilt',{exact:true}).fill('12'); await page.getByLabel('Figure arm on your right',{exact:true}).fill('150');
  await choose('Figure hair','bun'); state = await board();
  assert.deepEqual(state.appearance.figures,{one:{head:12,right:150,hair:'bun'}}); assert.deepEqual(state.items,posed.items);
  const waving = await figure('one'); assert.deepEqual(waving.pose,(await page.evaluate(()=>({x:0,y:0,scale:1}))),'A wave does not push her');
  await btn('Face the other way').click(); state = await board(); assert.deepEqual(state.appearance.figures.one,{head:-12,right:8,hair:'bun',left:150});
  await canvas().screenshot({path:path.join(out,'waving.png')});
  await btn('Undo').click(); await btn('Undo').click(); await btn('Undo').click(); await btn('Undo').click(); assert.deepEqual(await board(),posed);
  await btn('Undo').click(); // back to before the keyboard moves were reset
  note('Head tilt, arms, hair and Face the other way are stored per figure, undo one step at a time, and never move her.');

  // Two figures: each takes only what is on her.
  await page.getByLabel('Board size',{exact:true}).selectOption('roomy');
  await choose('Figure guide','two'); state = await board();
  const leftFigure = await figure('left'); await choose('Selected board piece',skirt); const stepsLeft = Math.round(-leftFigure.pose.x/.08);
  await nudge('Move left',stepsLeft); await choose('Selected board piece',shirt); await nudge('Move left',stepsLeft);
  const two = await board();
  assert.equal(await page.evaluate(()=>paperCouture.pinboard.dollCarry('left').items.length),2); assert.equal(await page.evaluate(()=>paperCouture.pinboard.dollCarry('right').items.length),0);
  await drag(await head('right'),-.3,.1); state = await board(); assert.deepEqual(state.items,two.items,'Her friend moves alone'); assert(close(state.appearance.guideTransforms.right.x-(await page.evaluate(()=>paperCouture.pinboard.decor.guideInfo('right').baseX)),-.3,.02));
  assert.match(await page.locator('.board-tools [role=status]').last().innerText(),/Nothing is pinned on her yet/);
  await drag(await head('left'),.25,0); state = await board();
  for (const [i,item] of state.items.entries()) assert(close(item.x-two.items[i].x,state.appearance.guideTransforms.left.x-leftFigure.pose.x));
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-guide-adjust').evaluate(e=>e.open=true);
  await choose('Guide to adjust','right'); await page.getByLabel('Figure head tilt',{exact:true}).fill('-10'); await page.getByLabel('Figure arm on your left',{exact:true}).fill('150');
  await choose('Guide to adjust','left'); await page.getByLabel('Figure head tilt',{exact:true}).fill('9');
  await choose('Pin style','brass');
  await canvas().screenshot({path:path.join(out,'two-figures.png')});
  note('With two figures, each carries only the pieces on her; the bare figure moves alone.');

  // Reload: the same board, the same figures.
  const kept = await board(); await page.keyboard.press('Escape'); await page.reload(); await settle();
  await page.getByRole('button',{name:/^View board/}).click(); assert.deepEqual(await board(),JSON.parse(JSON.stringify(kept)));
  assert(await page.evaluate(()=>paperCouture.pinboard.decor.paperFigures)); assert.equal(await page.evaluate(()=>paperCouture.pinboard.decor.figurePins.size),2);
  // The photograph keeps her, and is exactly the scene on screen.
  await page.locator('.board-finish > summary').click(); await btn('Photograph').click();
  assert(await page.evaluate(()=>paperCouture.pinboard.decor.guide.visible));
  const expected = await page.evaluate(()=>{const b=paperCouture.pinboard;b.selection.visible=false;b.renderer.setSize(b.layout.exportWidth,b.layout.exportHeight,false);b.renderer.render(b.scene,b.camera);return b.canvas.toDataURL('image/png')});
  const [download] = await Promise.all([page.waitForEvent('download',{timeout:120000}),btn('Save photograph').click()]); const file = path.join(out,'photograph.png'); await download.saveAs(file);
  assert.deepEqual(fs.readFileSync(file),Buffer.from(expected.split(',')[1],'base64')); await btn('Back to arranging').click();
  note('After a reload the board and both figures are the same; the photograph keeps them and matches the scene byte for byte.');

  // Astra's test. Two friends meet at the Saturday market; one brought the other a little folded clutch.
  // Both are dressed, the clutch is between their hands, and each steps away in turn.
  await pinLook('design=fit-flare&paper=plum-scatter'); state = await board(); const dress = state.items.at(-1).id;
  let right = await figure('right'); await pieceTo(dress,right.pose.x,right.pose.y);
  assert.deepEqual((await carries('right')).map(c=>c.id),[dress],'Her friend is dressed now');
  await page.locator('.board-finish').evaluate(e=>e.open=true); await page.locator('.board-guide-adjust').evaluate(e=>e.open=true);
  await choose('Guide to adjust','left'); await page.getByLabel('Figure arm on your right',{exact:true}).fill('40');
  await choose('Guide to adjust','right'); await page.getByLabel('Figure arm on your left',{exact:true}).fill('45');
  // Stand them so their near hands almost meet, with room on the board for each to step away.
  await drag(await head('left'),-1.0-(await figure('left')).pose.x,0); let near = [(await hands('left'))[1],(await hands('right'))[0]];
  await drag(await head('right'),.12-(near[1].x-near[0].x),near[0].y+.1-near[1].y);
  near = [(await hands('left'))[1],(await hands('right'))[0]];
  assert(Math.abs(near[1].x-near[0].x)<.25&&Math.abs(near[1].y-near[0].y)<.25,`Their hands almost meet (${JSON.stringify(near)})`);
  await page.keyboard.press('Escape'); await pinLook('design=clutch&paper=indigo-lattice'); state = await board(); const clutch = state.items.at(-1).id;
  await pieceTo(clutch,(near[0].x+near[1].x)/2,(near[0].y+near[1].y)/2);
  const held = id => carries(id).then(list=>list.find(c=>c.id===clutch));
  assert.deepEqual(await held('left'),{id:clutch,held:true}); assert.deepEqual(await held('right'),{id:clutch,held:true},'The clutch is in both their hands');
  await canvas().screenshot({path:path.join(out,'market.png')});
  // She steps away with it. Her friend, and everything her friend wears, stays put.
  let meeting = await board(); await drag(await head('left'),-.2,0); state = await board();
  const went = state.appearance.guideTransforms.left.x-meeting.appearance.guideTransforms.left.x; assert(went<-.15,`She stepped away (${went})`);
  assert(close(item(state,clutch).x-item(meeting,clutch).x,went),'The clutch went with her');
  for (const id of [skirt,shirt]) assert(close(item(state,id).x-item(meeting,id).x,went));
  assert.deepEqual(item(state,dress),item(meeting,dress),'Her friend\'s dress stayed put'); assert.deepEqual(state.appearance.guideTransforms.right,meeting.appearance.guideTransforms.right);
  assert.match(await page.locator('.board-tools [role=status]').last().innerText(),/2 pieces she is wearing and the Envelope clutch in her hand/);
  // She comes back, and this time her friend goes home with it.
  await drag(await head('left'),.2,0); assert.deepEqual(await held('right'),{id:clutch,held:true},'Back in both their hands');
  meeting = await board(); await drag(await head('right'),.2,0); state = await board();
  const left = state.appearance.guideTransforms.right.x-meeting.appearance.guideTransforms.right.x; assert(left>.15,`Her friend stepped away (${left})`);
  assert(close(item(state,clutch).x-item(meeting,clutch).x,left),'The clutch changed hands'); assert(close(item(state,dress).x-item(meeting,dress).x,left));
  for (const id of [skirt,shirt]) assert.deepEqual(item(state,id),item(meeting,id),'The first friend\'s shirt and skirt stayed put');
  assert.match(await page.locator('.board-tools [role=status]').last().innerText(),/the piece she is wearing and the Envelope clutch in her hand/);
  await canvas().screenshot({path:path.join(out,'handed-over.png')});
  note('Both dressed with a clutch between their hands: whoever steps away takes it, she can bring it back, and then her friend can take it instead. Nothing the other is wearing moves either time.');

  // A hand outranks a rectangle. The clutch sits on one doll's hand while most of it is inside the other doll's bounds.
  right = await figure('right'); const leftNow = await figure('left');
  await drag(await head('right'),leftNow.pose.x+1.7-right.pose.x,leftNow.pose.y-right.pose.y);   // she brings the clutch along
  const reach = (await hands('left'))[1]; await pieceTo(clutch,reach.x,reach.y);
  const clutchBox = await boxOf(clutch), mine = overlap(clutchBox,await region('left')), hers = overlap(clutchBox,await region('right'));
  assert(hers>mine,`The other doll's bounds hold more of the clutch (${hers.toFixed(3)} against ${mine.toFixed(3)})`);
  assert.deepEqual(await held('left'),{id:clutch,held:true},'It is in her hand, so it is hers'); assert.equal(await held('right'),undefined);
  meeting = await board(); await drag(await head('right'),.25,0); state = await board();
  assert.deepEqual(item(state,clutch),item(meeting,clutch),'The friend stepping away leaves it in her hand');
  // And a hand laid on a friend's clothes takes nothing: what is worn stays worn.
  await btn('Undo').click(); const hem = await boxOf(dress), touch = (await hands('left'))[1];
  await drag(await head('right'),touch.x-(hem.minX+.45),touch.y-hem.y); // her dress slides under the first friend's hand
  const laid = (await hands('left'))[1], under = await page.evaluate(([id,h])=>paperCouture.pinboard.decor.paperOver(h.x,h.y,paperCouture.pinboard.groups.get(id)),[dress,laid]);
  assert(under,'Her hand is on her friend\'s dress'); assert(!(await carries('left')).some(c=>c.id===dress),'A worn piece is never taken by a hand');
  note('With the clutch on one doll\'s hand and mostly inside the other doll\'s bounds, it stays with the hand. A hand resting on a friend\'s dress does not take the dress.');
  for (let i=0;i<4;i++) await btn('Undo').click();

  // Phone widths: no sideways scroll, and a finger picks her up too.
  for (const [width,height] of [[390,844],[320,568]]) {
    await page.setViewportSize({width,height}); await page.locator('.board-tools').evaluate(e=>e.scrollTop=0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    const cdp = await context.newCDPSession(page), from = await head('left'), start = await board();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]}); await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+14,y:from.y+6}]}); await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+26,y:from.y+12}]});
    await page.waitForFunction(()=>paperCouture.pinboard.drag?.moved); await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await page.waitForFunction(()=>!paperCouture.pinboard.drag);
    state = await board(); const moved = state.appearance.guideTransforms.left.x-start.appearance.guideTransforms.left.x; assert(moved>0);
    for (const id of [skirt,shirt]) assert(close(item(state,id).x-item(start,id).x,moved));
    await canvas().screenshot({path:path.join(out,`phone-${width}.png`)}); await btn('Undo').click(); assert.deepEqual(await board(),start);
  }
  note('At 390 and 320 px wide there is no sideways scroll and a touch drag on her head carries her clothes. Emulated touch only; no real phone.');
  assert.deepEqual(result.errors,[]); result.passed = true;
 } catch (error) { result.failure = String(error && error.stack || error); process.exitCode = 1; }
 finally { fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2)); console.log(JSON.stringify({passed:!!result.passed,failure:result.failure,errors:result.errors},null,2)); await browser.close(); }
})();
