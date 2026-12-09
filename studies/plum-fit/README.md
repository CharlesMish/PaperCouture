# Plum Blossom · waist fit study

A separate study of the single place where the Oat linen top meets the Plum
wrap skirt. It uses the pavilion's scenery, projection and walking limits,
and the shared paper stage's renderer, editing controls, Undo, photograph and
save handling. The doll, pose, camera, top, capelet, prints and scenery are the
same in every fit, so a difference at the waist comes from the skirt alone.

**Fit A, the centred waistband, was chosen.** It addresses the waistband
Charlie circled in the pavilion screenshot, and fresh Plum openings (the
original scene, the pavilion and the gate) now start with it: the scene recipe
places the skirt at `x: -0.123`. The study keeps the earlier placement
(`EARLIER_SKIRT_X` in `studies/plum-stage/units.ts`) as its first fit, so the
comparison and the ownership diagnostic stay available as evidence:

- [labelled diagnostic of the earlier waist](../../docs/doll-workshop/plum-waist-diagnostic.jpg)
- [full comparison](../../docs/doll-workshop/plum-waist-comparison.jpg)
- [the corrected openings, verified](../../docs/doll-workshop/plum-centred-openings.jpg)

The study's top and capelet are the frozen historical garments
(`historicalItems()`), with classic shoulders, so the comparison stays as it
was made after the scene began shipping deeper shoulders.

Saved arrangements keep their own skirt: a workshop board or study saved before
the change reopens unchanged, the pavilion's oldest saves (placements only)
restore the historical garments (the earlier skirt and the classic top), and nothing recentres a skirt the player moves,
resizes or refolds.

Open it from **Paper studies → Plum Blossom, a waist fit study**. It saves to
`paper-couture:plum-fit-study:1`; the workshop pinboard, the published Plum
scene and the pavilion, gate, rain and recital studies keep their own saves.

## Which paper is which

**Which paper is which** (beneath the picture) redraws the doll's own render
with every mesh in a flat colour for its owner, from the same renderer, camera
and pose, then restores the real materials (`identify.ts`). Each garment has
three colours: its printed face, the reverse of its paper where a fold turns
it over, and the lining a worn panel shows where it opens. In the earlier
outfit:

- the V at her neckline is the Oat top's lining, not the doll;
- the dark plum shapes low on the skirt are the reverse of the skirt paper;
- with the capelet on, its lining shows at the shoulders, and its hem ends
  2.6 cm above the waistband.

![Labelled diagnostic: the earlier waist, capelet off and on, with an ownership map from the same render](../../docs/doll-workshop/plum-waist-diagnostic.jpg)

## The waist

| Fit | What changes | Top below the band | Band centre | Band beyond the top, each side | Hem |
|---|---|---|---|---|---|
| Earlier (first fit) | nothing | 38 cm² | +6.2 cm | −6.5 / +6.2 cm | — |
| **A · Centred waistband** (chosen) | the skirt moves 6.2 cm | 0 | 0 | 0 / 0 | unchanged |
| B · Centred, 21 cm skirt | moved, and folded from 21 cm, not 20 cm | 0 | 0 | +1.0 / +1.0 cm | 3.4 cm lower |

Measured from the ownership map at her 1.75 m scale (200 px per board unit,
51.9 cm per unit). The capelet changes none of these numbers.

The earlier skirt's waistband was already as wide as the top (0.87 board units
against 0.875), but it was placed 0.12 units to one side. On that side the
top's lower corner shows below the band; on the other the band overhangs the
top. Centring the same skirt closes both, with the band flush to the top's
edges. With the top removed, the centred skirt sits on her hips symmetrically;
with the skirt removed, the top is identical in every fit; with the top off and
the capelet on, the waist is unchanged.

B gives a small overlap at both sides, at the cost of a slightly longer skirt.
A was recommended and chosen: it needs no new paper size, and the band and top already
match. Neither fit needed a change to the fold construction, a layering
change, or a patch at the join. Putting the top over the skirt was tried and
rejected: it reads as an untucked vest, and it hides the skirt's band rather
than fitting it.

Every fit keeps the folded paper rigid: `scripts/check-plum-fit.ts` checks
that point-to-point distances in the skirt change only by the paper ratio, and
that folds, print, tilt and the band's height are unchanged.

## Checks

- `npm run check:plum-fit` (part of `npm test`): fit construction and rigidity,
  and that the shipped skirt is fit A.
- `scripts/check-plum-centred-browser.cjs`: fit A in the fresh pinboard scene,
  pavilion and gate, read by picking, with the capelet off and on and after the
  skirt is taken off and put back; earlier and player-placed saves reopen as
  saved; a resize keeps the skirt's own x; the pavilion opening matches this
  study's centred fit pixel for pixel.
- `scripts/check-plum-fit-browser.cjs` against a production build
  (`BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM`, `OUT_DIR`): each fit with the
  capelet off and on read from the ownership map, garment removal, the fit
  cycle and Undo, a resized skirt, the shelter, exact reload, photograph, flat
  view, isolated saves, and tablet and phone layouts in Chromium emulation.

`diagnose.html` is a development page (not built or linked) that renders any
fit and worn set offscreen, for the diagnostic images.
