# Paper umbrella study

The umbrella is one board prop assembled from two folded squares: the chosen
paper forms its canopy, and Slate grain forms its handle. At the recommended
20 cm canopy size, the handle starts from a 16 cm square. Choosing a different
starting size before pinning keeps that ratio. The board's single-square resize
control is not offered for this two-square assembly.

It is available through Paper studies → A Little Rain and its Refold control.
The scene uses quiet Copper fleck to make the pleats easier to see. It is currently
omitted from Browse pieces and the general design menu; a direct umbrella or
refold link still opens the study and names it in the menu.

![Open and closed arrangements captured with Photograph](umbrella-comparison.jpg)

## Construction and limits

The open canopy uses the fan's intact half-octagon blank and rigid radial
pleats, with a 164-degree spread. It begins reverse-up and is turned over after
pleating, putting the folded detail on the printed outside. The eight operations
include those two turns. Its silhouette is still polygonal: the requested
scalloped hem and small top tip are not resolved. The rain scene now uses a
less pronounced -6-degree tilt; that is a composition change, not a cure for
the canopy's silhouette at every tilt.

The closed canopy uses the whole square's length, narrowed twice, with tapered
top corners and a turned lower edge. Its six operations produce a long bundle
covering most of the shaft, instead of a short fan leaf above a long bare stick.
Open and closed are separate authored folded arrangements, not a demonstrated
continuous opening mechanism. Both retain the original square's material and
use the same paper design, print placement and starting size.

The handle is a second intact square narrowed to an eight-layer strip, then
folded twice diagonally. Its tip now returns upward, parallel to the shaft with
a small gap, forming an angular J. The two layered bends still reach a rendered
hinge offset of 15 layer gaps. This exceeds the eight-layer simple-fold bound;
it has not become physically proven. A twice-narrowed handle was tried, but its
wider and shorter hook looked worse in the photograph, so it was not retained.
The handle still uses its previous 16-layer geometry-test allowance. This
exception is explicit in the check and is a reason to keep the design a study.

The sheets are assembled without an authored locking joint. The studio teaches
the canopy and adds the prepared handle at completion. The handle's own seven
operations are in the source and covered by geometry checks, but it does not
have a separate interactive workshop.

## Capture and saved boards

`src/board/umbrella.ts` creates finished SheetView objects for both sheets and
uses the ordinary board capture. Studio captures and `captureUmbrella` snapshots
are compared byte for byte. The record uses `foldRecipe` with `design: 'umbrella'`
and `umbrella: 'open' | 'closed'`, plus `paperSize.companionCm` for the smaller
handle. No independent handle item is placed on the board.

The material-space grip remains `(0, -0.4)`, including for old saved umbrellas.
Its captured handle matrix includes the scale and recentering, so switching to
the new construction can retain the old grip. Loading a saved umbrella keeps
its frozen drawing; opening, closing or refolding deliberately uses the updated
construction. The rain recipe anchors this grip directly to the doll's hand,
rather than estimating placement from the whole umbrella's bounding box.

## Verification

`npm run check:umbrella` checks retained paper, valid resting states and crease
connections, plus strict interior triangle piercing at 41 poses per operation.
The maximum rendered hinge offsets are 0.051515 model units in the open radial
collapse (9.37 gaps, within its existing 12-gap collapse allowance), 0.0385 in
the closed bundle (7 gaps), and 0.0825 at the handle bends (15 gaps).

`check-umbrella-studio-browser.cjs` pins both completed states through the real
buttons and compares their snapshots with the canonical capture. The rain
check exercises grip alignment, opening, carrying, refolding, Undo, reload and
rejected edits at the board edge.

The open canopy’s 9.37 rendered layer gaps also exceed the eight-gap
simple-fold guideline. Include both canopy and handle in the physical trial.

These are discrete geometry and Chromium checks. Physical paper, continuous
opening, attachment strength, iPad/Pencil and Safari remain untested. See
[the review follow-up](../doll-workshop/review-follow-up.md) for this pass's exact
browser transport and verification record.
