// PARKED STUDY, not a check. Needs the dev server (it imports src/board/umbrella.ts). BASE_URL=http://127.0.0.1:5199
// Poses the rain doll's umbrella arm down and places the closed umbrella by its grip, in several ways; photographs each.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'); const fs = require('fs');
(async () => {
  const base = process.env.BASE_URL || 'http://127.0.0.1:5199', out = process.env.CAPTURE_DIR || '.umbrella-lowered'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const variants = [
    ['1-raised', null, 0],          // as it is: arm raised, closed
    ['2-lowered-tip-forward', 12, 135],  // arm down, held by the handle, tip angled forward to the ground like a cane
    ['3-lowered-straight', 12, 180],     // arm down, hanging straight from the handle
    ['4-lowered-tip-back', 12, 225],     // arm down, tip trailing behind
  ];
  const report = {};
  for (const [name, arm, tilt] of variants) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
    const p = await ctx.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
    await p.goto(`${base}/?scene=rain-shelter-planter`); await p.waitForFunction(() => paperCouture.pinboard?.state.items.length === 5); await p.waitForTimeout(500);
    report[name] = await p.evaluate(async ([arm, tilt]) => {
      const b = paperCouture.pinboard, { umbrellaGrip } = await import('/src/board/umbrella.ts');
      const umbrella = () => b.state.items.find(i => i.foldRecipe?.design === 'umbrella');
      if (arm !== null) {
        b.mutate(() => { b.state.appearance.figures = { ...b.state.appearance.figures, one: { ...b.state.appearance.figures.one, right: arm } }; });
        b.render();
        const hand = b.decor.guideHands('one')[1], item = umbrella(), g = umbrellaGrip(item), a = -tilt * Math.PI / 180;
        b.mutate(() => { const u = umbrella(); u.tilt = tilt; u.x = hand.x - (g.x * Math.cos(a) - g.y * Math.sin(a)); u.y = hand.y - (g.x * Math.sin(a) + g.y * Math.cos(a)); });
        b.render();
      }
      const item = umbrella(), g = umbrellaGrip(item), a = -item.tilt * Math.PI / 180, grip = { x: item.x + g.x * Math.cos(a) - g.y * Math.sin(a), y: item.y + g.x * Math.sin(a) + g.y * Math.cos(a) };
      const hand = b.decor.guideHands('one')[1], box = b.selection.box.clone().setFromObject(b.groups.get(item.id), true), feet = Math.min(...b.state.items.filter(i => i.title.startsWith('Ankle')).map(i => b.selection.box.clone().setFromObject(b.groups.get(i.id), true).min.y));
      return { tilt: item.tilt, gripToHand: +Math.hypot(grip.x - hand.x, grip.y - hand.y).toFixed(3), held: b.dollCarry('one').items.some(c => c.id === item.id && c.held),
        umbrellaBottom: +box.min.y.toFixed(2), bootsBottom: +feet.toFixed(2), boardBottom: -b.layout.height / 2 + .08 };
    }, [arm, tilt]);
    await p.locator('.board-finish').evaluate(e => e.open = true); await p.getByRole('button', { name: 'Photograph', exact: true }).click();
    const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Save photograph', exact: true }).click()]); await d.saveAs(`${out}/${name}.png`);
    await ctx.close();
  }
  console.log(JSON.stringify(report, null, 1)); await b.close();
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
