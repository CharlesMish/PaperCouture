/* Serve Vite dev (npm run dev). The store's tests use its source imports in
 * an isolated local page. No test routes or hooks are part of the app. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.BASE_URL || 'http://localhost:5173/';
const target = new URL('test-personal-store.html', base).href;

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
  try {
    const pageFor = async (context, lane) => {
      const p = await context.newPage();
      await p.route(target, (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Personal paper store</title>' }),
      );
      await p.goto(target);
      await p.evaluate(async (lane) => {
        if (lane === 'lan') Object.defineProperty(globalThis.crypto, 'subtle', { value: undefined });
        if (lane === 'blocked')
          Object.defineProperty(globalThis, 'indexedDB', {
            get() {
              throw new Error('Storage unavailable');
            },
          });
        window.store = await import('./src/papers/personal.ts');
        window.designs = await import('./src/papers/index.ts');
        window.sheet = async (paper) => {
          const c = document.createElement('canvas');
          c.width = c.height = 300;
          const ctx = c.getContext('2d');
          paper.drawFront(ctx, 300);
          const front = c.toDataURL();
          paper.drawBack(ctx, 300);
          return [front, c.toDataURL()];
        };
        window.json = (data) => new File([JSON.stringify(data)], 'print.json');
        window.failed = async (work) => {
          try {
            await work();
            return false;
          } catch (e) {
            return !!e.message;
          }
        };
        window.db = () =>
          new Promise((resolve, reject) => {
            const req = indexedDB.open('paper-couture.my-papers');
            req.onsuccess = () => resolve(req.result);
            req.onerror = reject;
          });
      }, lane);
      return p;
    };
    const cx = await browser.newContext();
    const p = await pageFor(cx),
      parent = await pageFor(cx);
    assert.deepEqual(await parent.evaluate(() => store.loadPersonalPapers()), []);
    const tile = {
      format: 'pattern-lab.tile',
      version: 1,
      repeat: { width: 260, height: 150 },
      name: 'Diagonal',
      image: {
        src:
          'data:image/svg+xml,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="M0,0L100,100H0Z" fill="#bd5a38"/></svg>',
          ),
      },
      edit: 'https://example.invalid/ignored',
    };
    const first = await p.evaluate(async (tile) => {
      const image = await store.importPaperImage(json(tile));
      const recipe = { ...store.defaultPersonalRecipe(image), turn: -45 };
      const paper = await store.savePersonalPaper(recipe);
      const again = await store.savePersonalPaper({ ...recipe, turn: 315 });
      const packet = JSON.parse(await (await store.exportPersonalPaper(paper.id)).text());
      const images = store.listPersonalImages(),
        papers = store.listPersonalPapers();
      return {
        id: paper.id,
        hidden: paper.hidden,
        again: again.id,
        packet,
        count: [images.length, papers.length],
        ratio: image.ratio,
        sheets: await sheet(paper),
        file: packet.image.src.slice(0, 22),
      };
    }, tile);
    assert.equal(first.hidden, true);
    assert.equal(first.id, first.again);
    assert.equal(first.ratio, 260 / 150);
    assert.equal(first.packet.recipe.turn, 315);
    assert.equal(first.packet.recipe.style, 'tile');
    assert.equal(first.file, 'data:image/png;base64,');
    assert.deepEqual(first.count, [1, 1]);
    // New edit from a Refold frame must be discoverable in the parent.
    assert.deepEqual(
      await parent.evaluate(async (id) => {
        const before = store.personalRecipe(id);
        await store.loadPersonalPapers(true);
        return [!!before, await sheet(designs.findPaper(id))];
      }, first.id),
      [false, first.sheets],
    );
    const fresh = await pageFor(await browser.newContext(), 'lan');
    assert.deepEqual(
      await fresh.evaluate(async (packet) => {
        const restored = await store.importPaperImage(json(packet));
        const paper = await store.savePersonalPaper(restored.recipe);
        return [paper.id, await sheet(paper)];
      }, first.packet),
      [first.id, first.sheets],
    );
    // Changing one recipe cannot rewrite the earlier print.
    const second = await p.evaluate(
      async ({ id, tile }) => {
        const image = await store.importPaperImage(json(tile));
        const recipe = { ...store.personalRecipe(id), name: 'Ivory', reverse: '#eeffff', x: 0.15 };
        const paper = await store.savePersonalPaper(recipe);
        recipe.name = 'Mutated after save';
        const connection = await db();
        const counts = await Promise.all(
          ['images', 'papers', 'pictures'].map(
            (k) =>
              new Promise((resolve) => {
                const req = connection.transaction(k).objectStore(k).count();
                req.onsuccess = () => resolve(req.result);
              }),
          ),
        );
        return [
          counts,
          paper.id,
          store.personalRecipe(paper.id).name,
          await sheet(designs.findPaper(id)),
          await failed(() => store.removeUnusedImage(image.id)),
        ];
      },
      { id: first.id, tile },
    );
    assert.deepEqual(second[0], [1, 2, 1]);
    assert.notEqual(first.id, second[1]);
    assert.deepEqual(second.slice(2), ['Ivory', first.sheets, true]);
    const reload = await pageFor(cx);
    assert.deepEqual(
      await reload.evaluate(async (id) => {
        const warnings = await store.loadPersonalPapers();
        return [warnings, store.listPersonalPapers().length, await sheet(designs.findPaper(id))];
      }, first.id),
      [[], 2, first.sheets],
    );
    assert.deepEqual(
      await p.evaluate(
        async ({ tile, packet }) => {
          const invalid = [
            null,
            {},
            { ...tile, repeat: { width: 0, height: 1 } },
            { ...tile, image: { src: 'https://example.invalid/unsafe.svg' } },
            { ...packet, recipe: { ...packet.recipe, imageId: 'another' } },
            { ...packet, recipe: { ...packet.recipe, ground: 'unsafe' } },
            { ...packet, recipe: { ...packet.recipe, name: '<img>' } },
            { ...packet, recipe: { ...packet.recipe, scale: 0 } },
          ];
          const rejected = await Promise.all(
            invalid.map((data) => failed(() => store.importPaperImage(json(data)))),
          );
          const result = await failed(() =>
            store.importPaperImage(new File(['corrupt'], 'bad.png', { type: 'image/png' })),
          );
          return [
            rejected.every(Boolean),
            result,
            store.listPersonalPapers().length,
            store.listPersonalImages().length,
          ];
        },
        { tile, packet: first.packet },
      ),
      [true, true, 2, 1],
    );
    // Ordinary files are flattened and bounded. Pixelated tiles retain that hint.
    assert.deepEqual(
      await p.evaluate(async (tile) => {
        const c = document.createElement('canvas');
        c.width = 2400;
        c.height = 1600;
        const results = [];
        for (const type of ['image/png', 'image/jpeg', 'image/webp']) {
          const f = new File([await new Promise((r) => c.toBlob(r, type))], 'paper', { type });
          const img = await store.importPaperImage(f);
          results.push([img.width, img.ratio, img.single]);
          await store.removeUnusedImage(img.id);
        }
        const px = await store.importPaperImage(
          json({ ...tile, image: { src: c.toDataURL() }, rendering: 'pixelated' }),
        );
        await store.removeUnusedImage(px.id);
        return [results, px.pixel, px.ratio, store.listPersonalImages().length];
      }, tile),
      [Array(3).fill([2048, 1.5, true]), true, 260 / 150, 1],
    );
    // Missing pixels give warnings and unknown IDs rather than silently
    // registering a default paper in place of the unavailable print.
    await p.evaluate(async () => {
      const connection = await db();
      await new Promise((resolve) => {
        const tx = connection.transaction('pictures', 'readwrite');
        tx.objectStore('pictures').clear();
        tx.oncomplete = resolve;
      });
    });
    const missing = await pageFor(cx);
    assert.deepEqual(
      await missing.evaluate(
        async ({ packet, id }) => {
          const warnings = await store.loadPersonalPapers();
          const absent = !designs.PAPERS.some((p) => p.id === id);
          await store.importPaperImage(json(packet));
          const restored = await store.loadPersonalPapers(true);
          return [!!warnings.length, absent, restored, await sheet(designs.findPaper(id))];
        },
        { packet: first.packet, id: first.id },
      ),
      [true, true, [], first.sheets],
    );
    const blocked = await pageFor(await browser.newContext(), 'blocked');
    assert.deepEqual(
      await blocked.evaluate(
        async (tile) => [
          !!(await store.loadPersonalPapers()).length,
          await failed(() => store.importPaperImage(json(tile))),
          store.listPersonalImages().length,
          designs.findPaper('stripe-disc').id,
        ],
        tile,
      ),
      [true, true, 0, 'stripe-disc'],
    );
    console.log(
      'Personal papers passed. Imports, portable ID on LAN, duplicate images, restores, storage errors and recovery verified.',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.stack?.slice(0, 900) ?? e);
  process.exitCode = 1;
});
