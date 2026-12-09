# Plum Blossom · shoulder fit study

A separate study of where the Oat linen top meets Plum's shoulders and arms
in the garden pavilion. It uses the pavilion's scenery, projection and walking
limits, the shared paper stage's renderer and editing controls, and the
shipped outfit: the centred skirt (waist fit A), the Oat top and the capelet
with their prints. Every piece keeps its place. The only change under test is
the top's two shoulder folds.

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
| Shipped | 23.1 cm² | +0.8 cm | 0 | 2.6 cm |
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
pixel reading, against 27.6 cm² for the shipped top.

## The construction under test

The Cross-wrap top's `wrap-shoulder-left` and `wrap-shoulder-right` folds turn
each outer top corner behind the front along a sloping crease:

- **Shipped:** the crease runs from (∓0.60, 0.68) to (∓0.43, 1), in
  half-square units.
- **Deeper:** the same crease moved parallel to itself 0.0175 inwards, from
  (∓0.60, 0.647) to (∓0.4125, 1). On the 18 cm square that is **1.6 mm**
  across, so each corner folds a little deeper.

It is still one valley fold of the same corner, from the side edge to the top
edge. Nothing else in the sequence changes: the panels, the hem, the print and
the paper are all the same. See `shoulders.ts`.

The study carries a top **folded from that construction**, not a redrawn
outline. It was made like this:

1. The two shoulder creases in `src/fold/outfitCollection.ts` were changed
   locally, on the dev server only.
2. The workshop folded the Oat linen top through its own buttons
   (`?design=wrap-top&paper=oat-linen&turn=0&step=99`) and pinned it at 18 cm.
3. The pinned snapshot was saved as `deeper-shoulder-top.json`, and the source
   change was reverted.

The same procedure with the shipped crease reproduces the scene's top byte for
byte. `scripts/check-plum-shoulder.ts` (part of `npm test`) checks the result:

- Both constructions pass the outfit fold checks: valid states, rigid facets,
  closed hinges, nothing below the table, no piercing, and a lining share in
  range.
- Each capture's sheet vertices are exactly its construction's folded facets.
- The two tops share paper, print, parts and capture matrices. Only
  shoulder-corner vertices move.

The study swaps only the top's folded sheet geometry. Its place, size, print
and tilt are kept, so a resized or reprinted top can be compared too.

![Shipped and deeper shoulder fold: capelet off and on, top removed, in the pavilion, and its pixels](../../docs/doll-workshop/plum-shoulder-comparison.jpg)

## Limits

- **Refold** reopens the shared Cross-wrap top design, whose shoulders are
  unchanged. A top folded again in the study returns with the shipped
  shoulders, and **Try the deeper shoulder fold** applies the deeper fold
  again. Undo brings back the previous top.
- **A larger top** stands beyond the capelet with either fold, just as a larger
  coat would.
- **Digital checks only.** These checks do not certify physical foldability.
  Nothing has been tried in paper or on a real device.

## Proposed shared change (not made)

Changing the Cross-wrap top's two shoulder creases is a change to a shared
design. It would apply to every newly folded Cross-wrap top, including:

- the First Tracks and Plum garden scenes;
- the original Plum scene, once its board is rebuilt from its recipe.

Existing saved boards keep the tops they captured. The proposal:

1. Change the two `wrap-shoulder` creases in `src/fold/outfitCollection.ts` to
   `shoulderCrease(0.0175)`.
2. Rerun `check-outfit-folds`.
3. Rebuild the scenes that use the top, with `build-scene.cjs`.
4. Re-take their pictures, after checking each scene's doll in the same way.

It should be coordinated with Astra's rain sleeve study before anyone edits
shared fold or dressing code. This study changes neither.

## Checks

- `npm run check:plum-shoulder` checks the construction and the captures.
- `scripts/check-plum-shoulder-browser.cjs` runs against a production build
  (`BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM`, `OUT_DIR`). It covers:
  - the shipped top proud of her arms, with Oat beyond the capelet;
  - the deeper fold flush within 1 px, with the capelet covering it;
  - that only the top's fold changes;
  - removing and replacing the top with the capelet off and on, and the skirt
    off and on;
  - Undo, sizing to 20 cm, Refold cancel and return, exact reload and the
    photograph;
  - Restore opening and untouched other saves;
  - tablet and phone layouts, in Chromium emulation only.

`diagnose.html` is a development page, neither built nor linked. It renders
the outfit with the top moved, resized or given either fold, and with the
capelet resized, for the diagnostic images and the table above.
