# Plum Blossom · shoulder fit study

A separate study of where the Oat linen top meets Plum's shoulders and arms
in the garden pavilion. It uses the pavilion's scenery, projection and walking
limits, and the shared paper stage's renderer and editing controls. The outfit
is the centred skirt (waist fit A), the Oat top and the capelet, with their
prints. Every piece keeps its place. The only change under test is the top's
two shoulder folds.

**The deeper fold was adopted.** New Cross-wrap tops now fold deeper shoulders
by default, and the six scenes that wear the top were rebuilt with them. The
study still opens on the **classic** top as fixed evidence: the frozen
historical garment (`historicalItems()` in `studies/plum-stage/garments.ts`),
not the scene's current top. So rebuilding a scene can never change what the
study calls classic.

Open it from **Paper studies → Plum Blossom, a shoulder fit study**. It saves
to `paper-couture:plum-shoulder-study:1`. The workshop board, the published
scene and the pavilion, gate, waist fit, rain and recital studies keep their
own saves and defaults.

## Diagnosis

![Shoulders with the capelet off and on and the top removed, each with an ownership map from the same render](../../docs/doll-workshop/plum-shoulder-diagnostic.jpg)

**Which paper is which** (beneath the picture) recolours the doll's own render
by owner (`../plum-fit/identify.ts`). At the shoulders it shows:

- **Doll card.** Her body, neck and arms are one card. Her arm line runs from
  the shoulder point down the outside of each upper arm.
- **Oat top.** Its printed front covers both shoulders. Its lining shows only
  in the V, not at the shoulders.
- **Capelet.** Its printed front panels lie over the top. Its lining (the back
  panel) shows as a dark wedge above each shoulder, behind the top.

What is wrong is in one place. **With the capelet on, a strip of Oat shows
along the outer edge of each shoulder** (23 cm² at her 1.75 m scale). The
cause is two silhouettes that disagree:

- **The top's folded shoulder.** Its sloping edge runs parallel to her arm
  line but stands 3 px outside it (200 px per unit), which is 0.8 cm at her
  scale, on both sides.
- **The capelet's fit.** It is placed at her neck by the shared outer-layer
  fit, and its sloping edge follows her arm line to within 1 px. With the top
  removed, it meets her arms cleanly.

So the outer layer is narrower at the shoulder than the garment it covers.
With the capelet off, the top's slightly proud shoulder reads as ease; where
her arm leaves the top, the outline steps in by those 3 px.

It is **not front/back ordering**. From back to front the map reads: capelet
lining, doll card, top, capelet front. Nothing is drawn ahead of what should
cover it. It is **not sideways placement** either, because both sides are
symmetric.

What the other remedies do, measured from the ownership map of the same render:

| Candidate | Oat beyond the capelet | Top edge vs her arm line | Bare card above the shoulders | Capelet hem above the waistband |
|---|---|---|---|---|
| Classic (as first shipped) | 23.1 cm² | +0.8 cm | 0 | 2.6 cm |
| Placement: top 0.02 units lower | 5.6 cm² | +0.2 cm | 3.2 cm² | 2.6 cm |
| Placement: top 0.03 units lower | 0.5 cm² | −0.1 cm | 10.3 cm² | 2.6 cm |
| Size: capelet from 18.75 cm | 3.0 cm² | +0.8 cm | 0 | 0.8 cm |
| Size: capelet from 19 cm | 0.1 cm² | +0.8 cm | 0 | 0 (meets the band) |
| **Fold: deeper shoulder crease** | **1.0 cm²** | **−0.1 cm** | **0** | **2.6 cm** |

- **Lowering the top** trades the strip for bare card above her shoulders. It
  also drops the neckline, because the top's shoulder line is only 3–5 px above
  hers.
- **Enlarging the capelet** covers the strip only by lengthening the capelet
  onto the waistband. That changes the composition.
- **Neither remedy** reaches the cause, which is the width of the top's folded
  shoulder.

The remaining 1.0 cm² of the fold change is single antialiased pixels along
the corners. It measures 3.5 cm² with the browser check's slightly looser
pixel reading, against 27.6 cm² for the classic top.

## The construction

The Cross-wrap top's `wrap-shoulder-left` and `wrap-shoulder-right` folds turn
each outer top corner behind the front along a sloping crease:

- **Classic:** the crease runs from (∓0.60, 0.68) to (∓0.43, 1), in
  half-square units.
- **Deeper:** the same crease moved parallel to itself 0.0175 inwards, from
  (∓0.60, 0.647) to (∓0.4125, 1). On the 18 cm square that is **1.6 mm**
  across, so each corner folds a little deeper.

It is still one valley fold of the same corner, from the side edge to the top
edge. The panels, the hem, the print and the paper are all the same.

The choice is now part of the shared design. It is the Cross-wrap top's
**Shoulders** fold choice (`wrapShoulderCrease` in
`src/fold/outfitCollection.ts`), offered before the shoulder folds and recorded
in the fold recipe as `shoulder: 'classic' | 'deeper'`.

A top saved before the choice existed has no `shoulder` in its recipe:

- The recipe stays valid, and Refold folds the top with classic shoulders,
  whatever the default.
- An unchanged Refold keeps its saved recipe exactly.

The study's deeper top was folded and pinned through the workshop with
`?design=wrap-top&shoulder=deeper&paper=oat-linen`. The same address with
`shoulder=classic` reproduces the historical classic top byte for byte. With
no shoulder in the address, the workshop now folds deeper shoulders. The study swaps only the top's folded sheet geometry and records
`shoulder: 'deeper'`, so its place, size, print and tilt are kept. Refold,
resizing and a new paper all keep the deeper shoulders.

`scripts/check-plum-shoulder.ts` (part of `npm test`) checks:

- the fold engine's results for both constructions, with both captures exactly
  their folds and only shoulder-corner vertices moving;
- that the classic crease is unchanged;
- the recipe rules: an older top refolds classic under either default, and new
  folds record their shoulders.

![Classic and deeper shoulder fold: capelet off and on, top removed, in the pavilion, and its pixels](../../docs/doll-workshop/plum-shoulder-comparison.jpg)

## Limits

- **A larger top** stands beyond the capelet with either fold, just as a larger
  coat would.
- **Digital checks only.** These checks do not certify physical foldability.
  Nothing has been tried in paper or on a real device.

## First Tracks, and the default

First Tracks wears the same Oat top, at 18 cm, under a swing coat. With only
the top's shoulder folds changed on its board:

- **Coat laid aside:** the classic top stands 1.0 cm beyond her arm line, and
  the deeper top 0.2 cm.
- **Coat on:** neither top shows beyond the coat (0 cm²). Only the top's
  shoulder corners against the collar change, and its brass pin moves by under
  a pixel.
- **No new bare card:** 22.3 and 22.5 cm² at the shoulders, the same neckline
  in both.

The photographs are in the [workshop notes](../../docs/doll-workshop/README.md#cross-wrap-top-shoulders-in-the-workshop).

**Adopted:** deeper shoulders are the default for newly folded Cross-wrap
tops. Each scene that wears the top records the choice in its recipe
(`design=wrap-top&shoulder=deeper`) and was rebuilt after its own fit was
checked. In each of the six scenes the deeper top:

- follows her arm line with the outer layer aside (+1.0 → +0.2 cm);
- shows far less Oat beyond a worn capelet (29.2 → 4.8 cm² on the pinboard),
  and none beyond the coat;
- adds no bare card at her shoulders (22.3 → 22.5 cm²).

Only the top changed in each rebuilt board: its folded sheet and its recipe.

![The six scenes with classic and deeper shoulders, outer layer aside and on](../../docs/doll-workshop/wrap-shoulder-six-scenes.jpg)

Saved arrangements are kept:

- Saved boards and study saves store their own tops. An older top without
  `shoulder` reloads and refolds classic, even with the deeper default
  enabled.
- The pavilion's oldest saves store placements only. They restore the frozen
  historical garments: the classic top and the earlier skirt.
- The waist fit study also uses the historical top and capelet, so its earlier,
  centred and 21 cm fits are compared as they were.

## Checks

- `npm run check:plum-shoulder` checks the construction and the captures.
- `scripts/check-wrap-shoulder-browser.cjs` runs against a production build.
  It runs with the deeper default enabled. It checks that the workshop pinboard
  reloads and refolds an older First Tracks top (a fixture of the board before
  the choice) unchanged, recipe included, and keeps its classic shoulders in a
  new paper.
  It also checks that a newly folded top is deeper by default, records its
  shoulders and keeps them through an unchanged Refold, resizing, a new paper at the new size, and
  reload.
- `scripts/compare-wrap-shoulders-browser.cjs` photographs all six scenes
  with each shoulder fold (classic from the frozen historical top), the outer
  layer worn and laid aside, and measures the shoulders from the board itself.
- `scripts/check-plum-shoulder-browser.cjs` runs against a production build
  (`BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM`, `OUT_DIR`). It covers:
  - the classic top proud of her arms, with Oat beyond the capelet;
  - the deeper fold flush within 1 px, with the capelet covering it;
  - that only the top's fold changes;
  - removing and replacing the top with the capelet off and on, and the skirt
    off and on;
  - Undo and sizing to 20 cm;
  - Refold: cancel, an unchanged return, a new paper (all keeping the deeper
    shoulders) and the shoulder choice made at the table;
  - exact reload and the photograph;
  - Restore opening and untouched other saves;
  - tablet and phone layouts, in Chromium emulation only.

`diagnose.html` is a development page, neither built nor linked. It renders
the outfit with the top moved, resized or given either fold, and with the
capelet resized, for the diagnostic images and the table above.
