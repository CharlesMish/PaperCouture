# A Little Rain — an editable doorway

A separate flat/stage comparison using the established `rain-shelter-planter`
board. Open **Paper studies → Try the editable rain doorway**. Open the umbrella,
walk toward the door, and close it there. Select any of the five pieces to lay
it aside, put it on, change its paper size, or use **Paper, pattern & Refold**.

![Opening, approach and changed shirt](../../docs/doll-workshop/rain-stage-comparison.jpg)

## Reused pieces and depth

The original skirt, camp-collar shirt, boots and Copper fleck umbrella retain
their captured folds, print recipes, sizes, tilt and raised-arm pose. The source
board is translated to a doll-centred origin. The doorway, pavement, newspaper
puddle and planter are rendered from `makeScenery`, rather than approximated
with a second drawing. A quiet shallow return and threshold give the doorway
thickness. The door remains closed; the normal walk approaches it, not through it.

The upright dressed card recedes as a whole. Her actual boot soles (or bare
soles when boots are removed) stay on the pavement. The normal approach leaves
her head, raised hand and umbrella clear. Farther back, the narrow doorway
return can cover paper. Its drawn footprint blocks picking; **Choose a piece**
still reaches every garment. The planter similarly covers both worn and loose
pieces. Scenery is fixed in this study, and never travels with the doll.

## One editor and separate storage

The shared `studies/plum-stage/` controller and renderer serve pavilion, gate
and rain. The configurable-wardrobe extension is isolated in its own commit;
[EXTENDING.md](../plum-stage/EXTENDING.md) describes the hooks for the parallel
recital study. Rain owns its source, layout and check; it does not copy the
editor or change the workshop's folding engine.

Open/close, paper-size changes and Refold preserve the umbrella's tilted grip.
Its companion handle square scales with its canopy square. The parked
lowered-arm experiment is not included. Oversized edits that would crop the
outfit are declined with a message. A rejected Refold remains open so the
player can revise it or cancel. Boots are independent pieces in this stage.

The unique save key is `paper-couture:rain-doorway-stage:1`. Existing workshop,
pavilion and gate saves and their opening recipes are untouched. Invalid or
concurrently changed saves are not overwritten. Cancel leaves the arrangement
alone; an applied edit is one Undo step. The original rain pinboards remain
available from their existing links and this study's separate-pinboard link.

## Verification

Run the repository's Node 24 typecheck, full test suite and production build.
Then serve `dist/` and run:

```
BASE_URL=http://127.0.0.1:4173/ node scripts/check-rain-stage-browser.cjs
```

The script accepts `PLAYWRIGHT_MODULE`, `CHROMIUM` and `OUT_DIR`. It uses actual
controls, pointer drags and emulated touch, with the read-only `rainStudy` hook
for observations. It checks the opening, walking, grip across open/close,
resize and Refold, changing paper, Cancel, Undo, foreground picking, save
isolation, exact reload, downloaded photograph, and narrow/tablet layouts.
It captures the opening, open umbrella, approach, closed umbrella at the door,
and a changed outfit. Run the gate and both pavilion browser checks as shared
editor regressions.

These are Chromium/software-rendering checks. They do not certify real iPad,
Pencil or Safari behavior, production hosting headers, or physical foldability.
The existing umbrella construction limitations still apply. No merge or live
publication is part of this study.
