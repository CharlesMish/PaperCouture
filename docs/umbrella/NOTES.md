# Paper umbrella

The umbrella is one selectable board prop assembled from two folded squares:
the chosen paper forms its canopy, and Slate grain forms its handle. At the
recommended 20 cm canopy size, the handle starts from a 16 cm square. Choosing
a different starting size before pinning keeps that ratio. The board's
single-square resize control is not offered for this two-square assembly.

![Open umbrella, saved through the app's Photograph button](umbrella-open.jpg)

## Construction and limits

`src/fold/umbrella.ts` uses the fan's intact half-octagon blank and rigid radial
pleats. The open arrangement has a 164-degree spread; the closed arrangement
has deeper pleats and a 16-degree spread. The latter points upward and is
placed higher on the stick so its folded lower edge meets the open canopy's
lower edge.

These are two authored folded arrangements, not a demonstrated continuous
opening mechanism. They are shown explicitly as choices before the first
canopy fold. The board switches the completed arrangement while retaining the
grip. Both states keep all of their original square's material and use the
same paper design, print placement and starting size.

The handle is a second intact square narrowed to an eight-layer strip, then
folded twice diagonally to form an angular hook. It is assembled behind the
canopy as two separate sheets; there is no authored locking joint. The studio
walks through the six canopy steps and adds the prepared handle at completion.
Its picker describes this as “6 canopy steps · two squares”. The handle's own
seven-operation construction is in the source and is covered by geometry
checks, but it does not have a separate interactive workshop.

## Shared capture and grip

`src/board/umbrella.ts` creates finished `SheetView` objects for both sheets and
uses the ordinary board capture. `captureUmbrella` is the common source for
arrangement changes and refolding. A real capture from the studio has exactly
the same frozen snapshot bytes.

The board record uses the ordinary `foldRecipe` with `design: 'umbrella'` and
`umbrella: 'open' | 'closed'`, plus `paperSize.companionCm` for the smaller
handle. No independent handle item is placed on the board. `umbrellaGrip`
derives the local grip from the handle's captured matrix, including any paper
size applied later. At 20 cm, its local coordinates are approximately
`(0, -0.9169233)` open and `(0, -0.9508664)` closed; the difference comes from
the ordinary snapshot recentering.

## Verification

- `npm run check:umbrella`: both canopy choices and the handle retain the full
  square, have valid resting states and crease connections, and show no
  strict interior triangle piercing in 41 sampled poses per operation.
- The largest rendered hinge offsets are 0.0495 model units in the open
  radial collapse, 0.04374 in the closed collapse, and 0.0825 at the handle's
  layered bends. The handle deliberately uses the sixteen-layer allowance
  at its elbows; the unbent stick is eight layers thick.
- `scripts/check-umbrella-studio-browser.cjs` runs against Vite dev. It pins
  both completed states through the real buttons, compares each with the
  shared helper byte for byte, checks both square sizes and saved choices,
  and optionally saves photographs with `CAPTURE_DIR=docs/umbrella`.
- The ordinary collection and fan checks cover the shared radial-pleat
  extraction. The chooser thumbnail includes the actual finished facets of
  both squares.

These checks are discrete geometry and Chromium checks. Physical paper,
continuous opening, attachment strength and a real touch device have not been
tested.
