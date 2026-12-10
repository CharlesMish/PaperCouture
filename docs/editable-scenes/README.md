# Editable scenes milestone

Four featured entrances reuse the shared stage: A Little Rain, the Plum pavilion,
Before the Recital waiting room, and First Tracks. All old URLs, comparison
studies and five main pinboard scenes remain available.

## Chosen openings

- Rain starts with the 21 cm blouse tucked into the centred wrap skirt. The
  other skirt button swaps the existing pleated skirt without rebuilding edited
  clothes. The original Rain, blouse and bottom studies keep their saves/openings.
- Plum and Recital use their existing pages and save keys without migration.
- First Tracks reuses its original seven folded pieces, posed doll, snowfield,
  trees and drift. The spare mitten attaches at the actual right hand. Boots
  stand by their drawn soles; the drift blocks picking where it covers paper.

Fresh Rain uses `paper-couture:rain-diorama:1`; First Tracks uses
`paper-couture:first-tracks-stage:1`. Neither reads or rewrites a pinboard save.
Unreadable/foreign saves stay untouched, as in the existing shared editor.

## Shared changes

Paired accessories use the existing pinboard matcher for paper, print placement
and size. Matching is reversible, and neither handed geometry nor individual
placement/angle is copied. First Tracks enables matching only in its fresh
opening; old saves are not opted in. Matched edits, including Refold, are one Undo
step. Scenery capture is extracted unchanged from Rain and reused by First Tracks.
The Rain bottom study exports its scene configuration for the featured Rain page;
there is still only one stage controller and one Refold table.

## Blouse with coats

See [outerwear comparison](outerwear.html). Both 21 and 22 cm were rendered with
and without the original swing coat and capelet, retaining their folds and sizes.
The coat accommodates the blouse; the close-fitting capelet leaves visible short
sleeve edges. Keep the original wrap top in Plum and First Tracks. No automatic
fit or broader size compatibility is claimed. The blouse remains reachable from
Rain/Refold and is not newly added to the free-fold design picker.

Reproduce the comparison with `scripts/check-blouse-outerwear.cjs` against the dev
server (`BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM`); the page never writes saves.

## Validation

See the integration PR for the final commands and results. All rendering and
interaction checks are desktop Chromium with software WebGL, including emulated
390/768 px layouts. No Safari, real iPad/Pencil or physical-paper claim.
