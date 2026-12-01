// Scene loads may finish after a player leaves or starts editing. Exercise the
// actual entry buttons with one delayed response; no existing browser profile.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:5199';
const sceneModule = /fish-market-saturday\.board(?:\.json\?[^#]*raw[^#]*|[^/]*\.js(?:\?.*)?)$/;
const waitForGate = promise => new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error('The delayed scene was not requested')), 30000);
  promise.then(value => { clearTimeout(timeout); resolve(value); }, error => { clearTimeout(timeout); reject(error); });
});
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    // Ignore development hot reloads while other builder work is in progress.
    if (page.routeWebSocket) await page.routeWebSocket('**', socket => socket.close());
    let release, requested, completed;
    const blockMarket = async () => {
      let sawRequest;
      requested = new Promise(resolve => { sawRequest = resolve; });
      await page.route(sceneModule, async route => {
        const response = await route.fetch();
        const gate = new Promise(go => { release = go; });
        sawRequest();
        await gate;
        await route.fulfill({ response });
      }, { times: 1 });
      completed = page.waitForResponse(response => sceneModule.test(response.url()) && response.status() === 200);
    };
    const settleMarket = async () => {
      release();
      const response = await completed;
      await response.finished();
      // Await that same module's evaluation, rather than assuming a delay is
      // enough for the original import's continuation to run.
      await page.evaluate(async url => { await import(/* @vite-ignore */ url); }, response.url());
    };
    const ready = () => page.waitForFunction(() => window.paperCouture);
    const board = () => page.locator('.pinboard-dialog');
    const status = () => page.locator('.board-tools [role=status]').last().innerText();

    await page.goto(base); await ready(); await blockMarket();
    await page.locator('.scene-entrance').getByRole('button', { name: 'Open Fish Market Saturday', exact: true }).click();
    await waitForGate(requested);
    assert.match(await status(), /^Opening Fish Market Saturday/);
    assert(await board().getByRole('button', { name: 'Open Before the Recital', exact: true }).first().isDisabled());
    // A harmless refresh must not make a second board entry clickable.
    await page.locator('.board-finish').evaluate(element => { element.open = true; });
    assert(await board().getByRole('button', { name: 'Open Before the Recital', exact: true }).first().isDisabled());
    await board().getByRole('button', { name: 'Return to folding', exact: true }).click();
    await page.getByRole('button', { name: 'Scenes', exact: true }).click();
    await page.locator('.scene-entrance').getByRole('button', { name: 'Open Before the Recital', exact: true }).click();
    await page.waitForFunction(() => paperCouture.pinboard.state.items.length === 2);
    const recital = await page.evaluate(() => JSON.stringify(paperCouture.pinboard.state));
    await settleMarket();
    assert.equal(await page.evaluate(() => JSON.stringify(paperCouture.pinboard.state)), recital);
    assert.match(await status(), /^Before the Recital is open/);
    console.log('Leaving a delayed scene and choosing another keeps the newer scene; stale completion cannot overwrite it or its status.');

    // A new context avoids the browser's fulfilled module cache for the second
    // slow load. Editing a board while its replacement loads cancels replacement.
    await context.close();
    const edits = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
    const edit = await edits.newPage();
    edit.on('pageerror', error => errors.push(String(error)));
    if (edit.routeWebSocket) await edit.routeWebSocket('**', socket => socket.close());
    let finish, sawRequest;
    const request = new Promise(resolve => { sawRequest = resolve; });
    await edit.route(sceneModule, async route => {
      const response = await route.fetch();
      await new Promise(resolve => { finish = resolve; sawRequest(); });
      await route.fulfill({ response });
    }, { times: 1 });
    await edit.goto(new URL('?studio=1', base).href); await edit.waitForFunction(() => window.paperCouture);
    await edit.getByRole('button', { name: /^View board/ }).click();
    await edit.locator('.board-welcome').getByRole('button', { name: 'Open Fish Market Saturday', exact: true }).click();
    await waitForGate(request);
    await edit.getByLabel('Pinboard background', { exact: true }).selectOption('Rose');
    const changed = await edit.evaluate(() => JSON.stringify(paperCouture.pinboard.state));
    const responseReady = edit.waitForResponse(response => sceneModule.test(response.url()) && response.status() === 200);
    finish(); const response = await responseReady; await response.finished();
    await edit.evaluate(async url => { await import(/* @vite-ignore */ url); }, response.url());
    assert.equal(await edit.evaluate(() => JSON.stringify(paperCouture.pinboard.state)), changed);
    assert.equal(await edit.evaluate(() => paperCouture.pinboard.state.background), 'Rose');
    assert.match(await edit.locator('.board-tools [role=status]').last().innerText(), /^Scene opening cancelled/);
    assert(await edit.locator('.board-welcome').getByRole('button', { name: 'Open Before the Recital', exact: true }).isEnabled());
    assert.deepEqual(errors, []);
    console.log('An edit during a delayed scene is saved, cancels the replacement, and restores the scene controls. No browser errors.');
    await edits.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
