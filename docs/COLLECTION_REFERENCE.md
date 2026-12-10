# Collection reference

Garment, accessory, paper and board notes collected from the former root README.
Use [the main README](../README.md) for the current scene-led entrance and setup,
and [the doll workshop](doll-workshop/README.md) for dressing, fit and Refold.
The links below preserve the design comparisons and construction limits behind
these pieces; their original review dates and candidate statuses are historical.
A shipped digital design can still await a physical folding trial.

For current selectable designs and papers, consult `src/fold/garments.ts`,
`src/fold/accessories.ts` and `src/papers/index.ts` at the repository root.

## Guest papers

Choose **Guest papers** in the workshop, or open `?gallery=guests`. Each photograph offers two finished folds. The links open in a separate tab with the guest’s paper, fold choices, rotation and starting square. Choose **Workshop** to work back through the folds, or **Pinboard** to keep a piece. Each guest paper is also available in the ordinary swatch picker.

- **Twice folded**, Fable 5.2 — a folding fan and reverse-colour kimono. The gallery uses Fable’s pinboard photograph.
- **Kintsugi celadon**, Gemini Argon — a one-shoulder gown and coat-dress. The gallery photograph was staged in the app from Argon’s two fold recipes.
- **Sardine run**, Astra — a camp-collar shirt and deep pleated skirt, photographed together as *Fish Market Saturday*.

The browser regression is `scripts/check-guest-papers.cjs` and runs against a served production build using `BASE_URL`.

## Garments and optional accessories

Choose Dress, Box jacket, Wrap skirt, Lapel vest or Pleated skirt from Design. After folding the garment, optionally
fold a separate diamond pin or a two-piece bow (one square per wing), choose its own paper and place or remove it.
At dress step 3, choose Straight, Classic A-line or Wide flare, then choose the sleeve angle at step 4.
The jacket and vest offer two body lengths. The wrap skirt offers either wrap direction and a broad
one-turn or narrow two-turn waistband. Use Revisit to return to a completed choice; paper, other
preferences and finished accessories are kept while affected folds are redone.
After folding both bow wings, optionally fold a third centre square with its own paper and rotation.
The experimental Fit-and-flare dress folds its nipped waist in one rigid collapse step
(`src/fold/collapse.ts`, relative to the repository root); see [its notes](fit-flare/NOTES.md). `npm run crease-pattern` writes a
printable crease pattern for every design to `docs/crease-patterns/`.
See [collection notes](geometry-collection/NOTES.md) and [styling notes](astra-review/STYLING_CHOICES.md). See
[the prototype notes](astra-review/JACKET_AND_PIN.md) for behavior and checks.

The Wrap skirt has eight or nine steps, the Pleated skirt seven; both have three waistband
attachment positions. The Lapel vest has eight steps and five clasp/lapel/panel positions.
See [garment study notes](garment-studies/NOTES.md).

Small flaps have 44px arrow handles: drag toward the arrow or tap to complete the
pending fold. See [owner-feedback fixes](feedback-pass/NOTES.md).

The garment and accessory selectors each present one collection. Construction
limits stay in the selected design note and in the design documentation; a
shared selector does not establish physical foldability. Paper categories remain.

## Print placement and pinboard

Use **Finish & photograph** on the board for cork or linen, optional pins (including slim white/black), independently movable/scalable flat outfit guides and a clean photograph view. See [the presentation pass](october-integration/presentation/NOTES.md).

See [the 12-piece / Roomy follow-up](october-integration/roomy-board/NOTES.md) for that board expansion, mobile corrections and checks.

Corner bloom and Plum scatter support bounded artwork sliding; Seed dashes has
verified half-cell positions. Fold any current piece, enter Display and use
Pinboard to explicitly pin that piece with its attached accessory. Return to folding, make another, and keep up to twelve independently arranged pieces. Choose Standard or Roomy in Board size; Roomy adds about 78% arranging area without resizing your paper. Standard remains the default. The board persists in this browser and exports the visible composite. See [the owner workflow and save limits](multi-piece-board/NOTES.md) and
[behavior, limits and checks](print-position-pinboard/NOTES.md).

## Outfit proportions

The pinboard offers an explicit starting-square size for each new capture. Suggested sizes
make the clutch and apron fit beside garments; earlier captures keep their exact saved size.
Boat-neck top, Cross-wrap top and Folded hat are experimental intact-square silhouettes.
Oat linen and Slate grain add quiet companions; Ginkgo pairs is a positionable paper study.
See [earlier sizes, comparisons and verification](outfit-collection/NOTES.md)
and the [portable brainstorming brief](outfit-papers/COMMISSION-BRIEF.md).

The Short-sleeved blouse is a study design sized to the rain doll: the camp
shirt's sequence with wide edge strips folded behind, a narrower body and short
sleeves that hang along her upper arms. It has ten steps and no fold choices.
Like the umbrella it is reached through its study, Refold or
`?design=blouse`, not the general chooser, until it has had a paper trial. See
[its notes](blouse/NOTES.md).

## Design and curation studies

Running stitch and Arc study add two papers. Pointed tabard is an experimental
one-square silhouette; Folded sash is a separate-square waist accent. The existing
paper scroll now shows curated choices first and experiments later, keeping every
old paper available. See [comparison, limits and play steps](design-curation/NOTES.md).

## Companion designs

Open-front capelet, two ankle-boot directions and Framed brooch are experimental
intact-square designs. Fold and pin each boot separately; a pair uses two board
slots. Suggested starting squares are 18 cm for the capelet, 8 cm per boot and
4.5 cm for the brooch, with Square and Rectangle fold choices. Plum seed adds a fixed two-sided oat/plum/sage print.
Existing positioned blossom papers work on all these designs. See the
[original review](companion-studies/NOTES.md) and the
[local capelet/brooch refinement](capelet-brooch/NOTES.md).

## External-design review

Camp-collar shirt and Folded necktie were reviewed alongside the refined
capelet and brooch. The shirt has folded collar and cuffs; the small tie
has a real knot pleat and uses an intact square. See the
[review and evidence](external-review/NOTES.md) for provenance, parked
outerwear studies, paper positioning and test limitations.

## Swing coat and companion papers

Swing coat adds a long open-front silhouette with folded facings and a broad
shawl-like shoulder yoke. Reed study, Broken twill and Copper fleck form a small
coordinated paper set. See [illustrated selection and checks](swing-coat/NOTES.md).
The coat remains an experimental flat silhouette with continuous lining.

## October integration

Riso proof, Crease bloom and Marbled endpaper from Claude’s October proposal
remain Experimental after review and corrections. Dusk wash adds a quiet broad
colour field. The recovered Folded mitten pair uses a retained top fold for a
shorter palm: one intact 6 cm square per hand, approximately 3.85 × 4.50 cm finished
after the [reviewed cuff refinement](october-integration/thumb-followup/NOTES.md).
These are flat ornaments with a low wrist-root thumb and no hand opening.
The original tall mitten and beret remain studies.

See [actual comparisons, decisions, test results and physical limits](october-integration/NOTES.md).
That integration preserved defaults and earlier IDs, the twelve-piece corkboard
and the visual chooser, with folded previews for the additions.

## Coat-dress

Coat-dress is one square folded in two rigid collapses: a sailor collar in front
that becomes a square cape across the back, fronts that meet under the collar and
open over an underskirt, short sleeves under the collar, a pleated waist and a
flared skirt. A Coat colour choice before the shoulders decides which side of the
paper the coat shows. `npm run check:coat-dress` covers it; `npm run fold-metrics`
compares physical-risk measurements across designs. See [the notes, scale and
checks](coat-dress/NOTES.md) and the [printable folding sheet](coat-dress/coat-dress-folding-sheet.pdf).

## One-shoulder gown

One-shoulder gown is one square folded into a floor-length column: a cupboard
fold for length, one straight fold for an asymmetric neckline whose corner
becomes a sash in the paper's other colour, the fit-and-flare's waist collapse
at an empire height, a single cap sleeve and a contrast hem band. A Gown colour
choice at the first fold decides which side the gown shows. `npm run check:gown`
covers it. See [the notes, scale and checks](gown/NOTES.md) and the
[printable folding sheet](gown/gown-folding-sheet.pdf).

## Kimono and obi

Kimono is the traditional paper kimono, from one square: square sleeves from one
rigid squash, a collar of the paper's other side down the front from a point at
the neck, and a body that narrows to the hem. A Kimono colour choice at the first
fold decides which side it shows. The Obi accessory folds from its own small
square (a band with a cord of the other colour) and goes at the kimono's waist.
`npm run check:kimono` covers both. See [the notes, scale and checks](kimono/NOTES.md)
and the [printable folding sheet](kimono/kimono-folding-sheet.pdf).

## Zori, folding fan and four classic papers

Zori is a flat sandal from one small square, with a thong of the paper's other
side brought round from the back layer by the kimono's collar fold at a shallower
angle; pin two for a pair. Folding fan is an open sensu of eleven panels from five
rigid pleats a side. Each has a colour choice at the first fold. The papers Seigaiha
waves, Asanoha, Polka dot and Houndstooth each come with a chosen reverse.
`npm run check:zori-sensu` covers the two pieces. See [the notes, scale and
checks](kimono-companions/NOTES.md) and the [printable folding
sheet](kimono-companions/zori-and-fan-folding-sheet.pdf).

## Twice folded (commissioned paper)

Twice folded is one Experimental two-sided paper: fold-and-clamp indigo with a second
dip of safflower red on the front, and the vat side of the same dye on the reverse.
It was styled on the Kimono and the Folding fan. See [the paper, the board and how to recreate
it](twice-folded/NOTES.md).

## Starting points and the placement review

**Position print** shows the finished piece beside the flat sheet and dims the parts of
the sheet the fold hides. Under them, **Starting points** offers the four turns, measured
placements for sparse sliding prints, a few named suggestions, and one you save with
**Save as my start**: from then on that paper begins there on that piece.
A curated paper begins from its suggestion on a piece that has one.
`docs/placement-review/review.html` (from the repository root) opens by double-click and shows every paper on every
piece at every turn, with findings and four fold sketches. See [the notes](placement-review/NOTES.md).

The camp shirt, coat-dress, fit-and-flare, gown, swing coat, capelet, cross-wrap top,
clutch and apron now take accessories, at positions placed for each piece.
