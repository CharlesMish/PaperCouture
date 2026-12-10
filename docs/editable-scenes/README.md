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

## Historical browser checks

The original PR23/24/25 fixtures stay byte-exact. Their early renderers raise
all successive pieces, while `8721e1b` intentionally changed the pinboard to
raise overlapping pieces only. Comparing the current PNG to those original
shadows is therefore no longer a valid preservation assertion.

The companion, capelet/brooch, external-outfit, necktie and fit-and-flare checks retain
`BASELINE_URL` for the original reader, exact saved snapshots and unknown-paper
recovery. They also require `RENDER_BASELINE_URL`, served from the unchanged
reviewed #80 integration base `60fa59315333ec2d4c1cf056f7946b1dcef2cbde`, for byte-exact
PNG comparisons. Both historical and current PNGs are saved as evidence.
`board-render-baseline.cjs` reads the same frozen snapshot without migration.
The #80 base understands the new deeper-shoulder recipe; its `src/board` and
`src/render` trees are byte-identical to pre-stack main `cb6cfaf`. Using the
earlier main reader for a new shoulder recipe would correctly reject it, even
though the frozen geometry is renderable. No recipe fields are stripped.

The pre-existing pinboard also recognises the two historical boot captures
asynchronously and adds their Refold recipes in memory. Legacy checks permit
only those exact two added recipe values; all frozen geometry, paper, placement,
existing recipes and original durable bytes still compare exactly. This removes
a timing-dependent whole-state assertion without changing recovery behavior.
Large PNG assertions compare hashes/bytes without printing multi-megabyte
buffer diffs; a mismatch remains a failure instead of exhausting Node's heap.

The outfit-composition check only uses its reference for the picture; its
`BASELINE_URL` therefore points directly at `cb6cfaf`. The independent paper
and geometry suites keep their original historical commits. The workflows
configure these sources separately; no archived fixture is regenerated.

## GitHub scope

The editable-scene dependency stack is #71 through #80, followed by this
integration (#81). It is integrated in that order, retaining the source
branches and historical comparisons. This does not publish the separate live
site.

Other open drafts are independent, not dependencies of the editable collection:

| Drafts | Disposition |
| --- | --- |
| #19 | Optional print/accessory wording follow-up on a historical base; retains its existing separate-review status. |
| #40 | Broad first-impressions/phone-layout prototype explicitly kept for hosted review, not direct merging. It needs its own current-source integration. |
| #43 | Independent keyboard focus and Design explanation proposal; keep for a focused keyboard review. |
| #49 | Afternoon fig guest paper; keep for its own visual and recipe review. |
| #20, #21, #32, #33, #38, #39, #41, #42, #44, #45, #50–#53, #56, #57, #67, #68 | Optional curator styling alternatives. None is needed for the four editable scenes; retained as drafts without silently adopting a new visual style. |

No draft or source branch is deleted as part of the milestone.

PR workflows cancel superseded runs of the same workflow on the same pull
request. Different PRs keep independent runs; the push-triggered fold-study
workflow is unchanged. This prevents successive review fixes from building a
queue of obsolete browser runs.

At 320×568, the populated pinboard's starting-square control needs a toolbar
scroll on both unchanged #80 and this candidate. The companion and production
checks now use ordinary scroll-into-view, then verify the full 44 px control is
visible and receives the press. They retain the no-overflow, board-aspect and
unchanged-capture assertions. No forced click or layout change is used.
