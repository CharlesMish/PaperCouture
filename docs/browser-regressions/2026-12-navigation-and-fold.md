# Browser navigation and mobile Fold regression

Baseline: `c4ab3a4389eac418edf8501169535ef0ce6625e3` (unchanged main).
This follow-up is independent of documentation PR #59.

## Reproduced locally

- `check-outfit-integration.cjs` timed out clicking View board under the open
  scene chooser with the four-piece legacy fixture. The actual entrance offers
  Continue my board. The check now uses that button when the chooser is open;
  its exact saved-state, export, Undo and reload assertions remain intact.
- `check-kimono-browser.cjs:97` timed out tapping Fold on the 320x568 viewport.
  A separate step-by-step probe found the obstruction at step 7 (displayed as
  step 8 of 8). The garment panel extended from y=100 to y=383; Fold occupied
  y=329.08 to y=373.08. Hit testing at its center returned the garment panel.

## Fix and regression coverage

Small/short screens now cap the garment panel at 25dvh and the fold/display dock
at 40dvh, with vertical scrolling. Long construction instructions and garment
controls remain available without either panel covering the other. No layering
or pointer-event trick is used. At the reproduced 320x568 state the upper panel
ends at y=242; after ordinary dock scrolling Fold is reachable and advances.

The kimono check retains its actual taps and adds nonoverlapping-panel assertions
at every fold, 844x390 landscape coverage, and real board/accessory round trips
through the scrollable controls. Existing 390x844 and 320x568 cases remain.
No test timeout was raised and no forced click/tap was added.

Run with a locally available Playwright and Chromium, in isolated browser
contexts. The outfit integration check uses a Vite development server because
its existing measurement code imports Three.js from Vite's dependency endpoint.
The kimono and outfit-production checks can run on the served production build.
Set BASE_URL, CAPTURE_DIR and, when needed, PLAYWRIGHT_MODULE and
CHROMIUM_EXECUTABLE_PATH as in the existing scripts. BASELINE_URL optionally
adds the outfit script's frozen PR23 pixel comparison.

Validation results are recorded in the follow-up PR. Browser evidence uses
Chromium software rendering and emulated touch, not a physical phone or Safari.

## Additional existing production-smoke failure

`check-outfit-production.cjs:120` fails its "Size choice initially reachable at320"
assertion on both unchanged main and this candidate. Both runs pass the initial
fold/capture/Undo/reload checks and export the same desktop PNG (SHA-256
`8929830a603cc54fa2b7d73966330897b9b01b8e282167e86f5f18885b5c129c`).
That initial-visibility assertion remains unchanged; this patch does not claim
that the complete outfit production-smoke suite passes. Its 320px board-toolbar
expectation needs separate investigation.
