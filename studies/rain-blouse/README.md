# A Little Rain: a blouse for the umbrella arm (playable comparison)

**Paper studies → Try the blouse at the rain doorway.** The rain doll opens in
her original outfit, with the camp-collar shirt on. The Short-sleeved blouse,
the candidate chosen from the [tops comparison](../rain-tops/README.md), lies
beside her, with the Lapel vest to compare.

- **Try it.** Drag the shirt off and the blouse on, or use **Choose a piece →
  Lay beside her / Put on**. Open and close the umbrella, here and at the
  doorway.
- **Edit it.** Select the blouse to change its paper square, or open
  **Paper, pattern & Refold**. It stays a blouse through all of them.
- **Go back.** **Restore opening** returns to the original outfit. **Undo**
  steps back one change at a time.

![The camp shirt and the blouse at the opening and the doorway, and the waist as placed, corrected and with the blouse removed](../../docs/doll-workshop/rain-blouse-before-after.jpg)

## What is and is not changed

- **Unchanged:** the doll, her pose, the skirt, boots, umbrella and its grip,
  the papers, the scenery and the stage. `studies/rain/` is imported, not
  edited. The rain doorway study, the rain scenes and every existing save are
  as they were. This page has its own save.
- **The blouse** is the design `blouse`
  ([notes](../../docs/blouse/NOTES.md)). Its simple neckline, plain sleeves and
  square shoulders are kept as selected.
- **The spare tops** are ordinary wardrobe pieces in the shared stage, so no
  new controls were needed for them. They are folded through the app by
  `scripts/build-rain-blouse-garments.cjs` and saved in `garments.json` with
  their own recipes.
- **One shared change:** a stage study can now offer a second scene button
  (`actions` in `studies/plum-stage/study.ts`). The rain page already uses its
  primary button for the umbrella.

The earlier evidence stays where it was: the sleeve diagnosis and the rejected
raised-sleeve fold in [`../rain-sleeve`](../rain-sleeve/README.md), and the
three-top comparison in [`../rain-tops`](../rain-tops/README.md).

## The waist

With the blouse on, a corner of the skirt shows beside its hem on her right,
and the hem overhangs the skirt on her left.

**Cause: the skirt's placement over an off-centre waistband.** It is not the
blouse's width.

- The wrap skirt's waistband is not in the middle of the skirt: it sits
  0.123 units to one side. The Plum waist study measured the same fold.
- The rain scene centres the skirt's *paper* on her. That leaves the waistband
  1.2 cm to her right.
- The camp shirt is wide enough (hem ±0.54) to cover it on that side. The
  blouse's hem is ±0.42.
- The waistband is 0.87 wide and the blouse's hem 0.84. Centred, they nearly
  match.

Measured on the stage's own render, where the blouse's hem crosses the skirt
(board units; 0.1 is 1 cm of paper):

| | Skirt beyond the hem, her left | Her right |
|---|---|---|
| As the scene places the skirt | −0.065 (the hem overhangs the skirt) | 0.160 |
| **Waistband centred** | 0.055 | 0.035 |

**The one correction offered: centre the waistband.** The button **Centre the
skirt's waistband** slides the skirt 0.123 units, and back. It is one Undo
step. Nothing is resized, widened or refolded, and the doll stays centred. What
remains is a line of skirt each side of the hem, 5.5 mm and 3.5 mm, which reads as a
waistband.

- **Its cost:** the skirt's hem moves with it, 1.2 cm toward her left, so it
  no longer sits evenly over her boots.
- **With the blouse removed,** the centred waistband sits evenly across her
  card; as first placed it stands out on her right.
- **Only for the opening skirt.** The 0.123 is a fixed measurement of the
  opening skirt: this fold from a 20 cm square. It is not recomputed.
  - After the skirt is resized or refolded, the button reads **Waistband
    offset: opening skirt only**. A press explains and moves nothing, and
    makes no Undo step.
  - A skirt that was already slid can always be put back where the scene
    placed it.
  - A new paper alone keeps the fold and the square, so the offset still
    applies.
  - A saved arrangement is never recentred on reload.
- **Scope:** the correction lives on this page only. The original opening
  keeps the scene's placement. Applying it to the rain scenes would be a
  recipe change for a later, separate proposal.

## Verified

`scripts/check-rain-blouse-browser.cjs` plays a production build in desktop
Chromium with the real controls and pointer. This is browser emulation: no
device was used and nothing was folded in paper.

- **Original opening.** The five rain pieces are the scene's own, in their
  places, all worn. Restore opening returns to it.
- **Both arms and the waist** at the opening and the doorway, umbrella open
  and closed:
  - some upper arm shows below each sleeve (1.6 cm² of 5.1), and the sleeves
    match;
  - both elbows are fully clear;
  - as much of each forearm shows as with no top at all;
  - the umbrella grip is in her hand, to under a millionth of a pixel, and has
    not moved.
- **Off and on.** Dragged off, put back with the selector: the same blouse in
  the same place. Undo steps back through both.
- **Paper change.** Refold in Oat linen returns the same folded sheet in the
  new paper, in place, at the same size. Undo restores Slate grain.
- **Refold.** The table opens on the blouse's own ten steps.
  - Cancel discards a change.
  - An unchanged Refold returns the blouse exactly.
  - Refold after a resize returns the blouse at the new size, in place.
- **Sizes.** 20, 22 and 23 cm keep the fit above, with the neckline held. At
  19 cm the hem no longer reaches the skirt, and at 24 cm a sleeve reaches the
  raised forearm, as documented.
- **Other tops.** The camp shirt and the vest go through the same Refold and
  keep their own designs.
- **Reload and photograph.** A reload restores the arrangement and the same
  picture. The photograph is the canvas.
- **Saves.** A save whose blouse slot holds another design is not accepted in
  its place and is left untouched. The workshop board and the other studies'
  saves are not written.
- **Layout.** No sideways scroll and 44 px buttons from 1024 to 320 px wide.

## Limits

- **Sizes.** The blouse fits her from 20 to 23 cm; it was folded for 21 cm.
- **One top at a time.** Nothing stops a player wearing two tops. Lay the
  shirt aside before putting the blouse on.
- **Beside her.** With everything laid out, pieces beside her can overlap.
  Choose a piece reaches each one.
- **Paper.** The blouse awaits a paper trial. The
  [design notes](../../docs/blouse/NOTES.md#paper-trial) say what to fold and
  what to look for.

## Further ideas, not in this pass

- A neckline with more shape, or a small collar.
- Sloped shoulders, by another fold order or narrower strips.
- Sleeve ends in the reverse colour.
- A hem as wide as the waistband.
- Centring the skirt's waistband in the rain scenes themselves.
- Listing the blouse under **Fold a piece**, with reviewed accessory
  positions, after the paper trial.
