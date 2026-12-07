// Exercise paired editing through ordinary board and Refold controls.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199';
(async () => {
 const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
 try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(30000);
  const errors=[]; page.on('pageerror', e=>errors.push(String(e)));
  const state=()=>page.evaluate(()=>structuredClone(paperCouture.pinboard.state));
  const button=name=>page.getByRole('button',{name,exact:true});
  const select=async design=>{const i=(await state()).items.find(i=>i.foldRecipe?.design===design);await page.getByLabel('Selected board piece',{exact:true}).selectOption(i.id);return i;};
  const paper=i=>i.snapshot.materials.filter(m=>m.paper).map(m=>m.paper);
  const pose=i=>[i.x,i.y,i.tilt];
  await page.goto(base);
  await page.getByRole('button',{name:'Open First Tracks',exact:true}).click();
  await page.waitForFunction(()=>paperCouture.pinboard.state.items.length===7);
  const opening=await state();
  const initialCarry=await page.evaluate(()=>paperCouture.pinboard.dollCarry('one').items.map(i=>i.id));
  assert.equal(initialCarry.length,6);
  await select('mitten-left');
  assert(await page.getByLabel('Match this pair',{exact:true}).isChecked());
  await button('Refold this left mitten').click();
  const frame=page.frameLocator('.refold-table iframe');
  await frame.getByRole('radio',{name:'Plum scatter',exact:true}).click();
  await frame.getByRole('button',{name:/Turn paper \(now/}).click();
  await frame.getByRole('button',{name:'Position print',exact:true}).click();
  const print=await frame.locator('.print-preview').boundingBox();
  await page.mouse.move(print.x+print.width*.5,print.y+print.height*.5);await page.mouse.down();
  await page.mouse.move(print.x+print.width*.6,print.y+print.height*.43,{steps:5});await page.mouse.up();
  await frame.getByRole('button',{name:'Done',exact:true}).click();
  await button('Fold and return').click();
  await page.locator('.refold-table').waitFor({state:'detached'});
  let after=await state();
  const mittens=after.items.filter(i=>i.foldRecipe?.design.startsWith('mitten-'));
  assert.deepEqual(paper(mittens[0]),paper(mittens[1]));
  assert.equal(paper(mittens[0])[0].id,'plum-scatter');
  assert.equal(paper(mittens[0])[0].turns,1);
  assert(Math.abs(paper(mittens[0])[0].position.x)>.01);
  for(const i of after.items) {
   const old=opening.items.find(x=>x.id===i.id);
   assert.deepEqual(pose(i),pose(old));
   if(!i.foldRecipe?.design.startsWith('mitten-'))assert.deepEqual(i,old);
  }
  assert.deepEqual(mittens[1].snapshot.geometries,opening.items.find(i=>i.id===mittens[1].id).snapshot.geometries);
  assert.deepEqual(await page.evaluate(()=>paperCouture.pinboard.dollCarry('one').items.map(i=>i.id)),initialCarry,'Spare stays spare');
  await button('Undo').click();assert.deepEqual((await state()).items,opening.items,'One Undo restores both');
  await select('mitten-right');
  const old=await state();
  await page.getByLabel('Selected piece paper square in centimetres').fill('5');await button('Apply paper size').click();
  after=await state();
  assert(after.items.filter(i=>i.foldRecipe?.design.startsWith('mitten-')).every(i=>i.paperSize.sideCm===5));
  for(const i of after.items)assert.deepEqual(pose(i),pose(old.items.find(x=>x.id===i.id)));
  // Rotation remains per-piece, through keyboard slider input.
  const tilt=page.getByLabel('Pinboard tilt',{exact:true});await tilt.focus();await tilt.press('ArrowLeft');await tilt.press('Tab');
  after=await state();assert.equal(after.items.find(i=>i.foldRecipe?.design==='mitten-right').tilt,31);
  assert.equal(after.items.find(i=>i.foldRecipe?.design==='mitten-left').tilt,-19);
  await page.getByLabel('Match this pair',{exact:true}).uncheck();
  await page.getByLabel('Selected piece paper square in centimetres').fill('6');await button('Apply paper size').click();
  after=await state();assert.equal(after.items.find(i=>i.foldRecipe?.design==='mitten-left').paperSize.sideCm,5);
  assert.equal(after.items.find(i=>i.foldRecipe?.design==='mitten-right').paperSize.sideCm,6);
  await page.getByLabel('Match this pair',{exact:true}).check();
  assert((await state()).items.filter(i=>i.foldRecipe?.design.startsWith('mitten-')).every(i=>i.paperSize.sideCm===6));
  // Boots keep opposite geometry while changing size together.
  await select('boot-right');assert(await page.getByLabel('Match this pair',{exact:true}).isChecked());
  await page.getByLabel('Selected piece paper square in centimetres').fill('7');await button('Apply paper size').click();
  after=await state();
  for(const i of after.items.filter(i=>i.foldRecipe?.design.startsWith('boot-'))) {
   assert.equal(i.paperSize.sideCm,7);assert.deepEqual(i.snapshot.geometries,opening.items.find(x=>x.id===i.id).snapshot.geometries);
  }
  await page.reload();await button('Continue my board').click();assert.deepEqual((await state()).items,after.items);
  await select('boot-left');assert(await page.getByLabel('Match this pair',{exact:true}).isChecked());
  // Existing boards gain the opt-in control without altering their saved outfit.
  const saved=await state();saved.items.forEach(i=>delete i.pair);
  await page.evaluate(s=>localStorage.setItem('paper-couture.pinboard.v1',JSON.stringify(s)),saved);
  await page.reload();await button('Continue my board').click();await select('boot-left');
  assert(!(await page.getByLabel('Match this pair',{exact:true}).isChecked()));
  assert.deepEqual((await state()).items,saved.items);
  await page.getByLabel('Match this pair',{exact:true}).check();
  assert(await page.getByLabel('Match this pair',{exact:true}).isChecked());
  // A real narrow layout still offers the checkbox, tilt and size action.
  await page.setViewportSize({width:390,height:844});
  await page.getByLabel('Match this pair',{exact:true}).uncheck();
  await select('mitten-left');await page.getByLabel('Pinboard tilt',{exact:true}).focus();
  await page.getByLabel('Pinboard tilt',{exact:true}).press('ArrowRight');await page.getByLabel('Pinboard tilt',{exact:true}).press('Tab');
  assert.deepEqual(errors,[]);
  console.log('Pairs: real Refold print/turn/placement, both directions, size, independent tilt, off/on, Undo, reload, old-save opt-in and narrow controls pass.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
