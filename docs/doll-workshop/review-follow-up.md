# Claude review follow-up — 1 December 2026

Based on PR #58 at `f3976d246646252278a4de8dc2ff7d57f937e723` (previous
playable runtime `b96b14c2`). This is a draft follow-up, not a deployment.

## Changes and remaining work

1. The hook now returns upward, parallel to the shaft with a gap, as an angular J.
2. The open canopy turns over after pleating so the pleated face is outside.
   Its silhouette still needs a scalloped hem and a small tip. The scene tilt is
   reduced from -12 to -6 degrees; the silhouette is not solved at every angle.
3. The closed canopy is a long folded bundle covering most of the shaft. It
   remains tip-up in the existing raised hand. No arm-raising animation or
   continuous opening mechanism is claimed.
4. The handle still exceeds the simple-fold thickness bound: 15 rendered layer
   gaps at its bends. A twice-narrowed construction was tested and rejected for
   its wider, shorter appearance. No physical foldability claim is made.
5. The scene-first entrance is retained, as Charlie requested earlier.
6. The umbrella is omitted from the ordinary design list. A Little Rain, its
   Refold control and direct study links still work. The studio labels it a study.
7. The Bookmark doll link is retained; this review did not request its removal.
8. All new records use `foldRecipe`. The earlier skirt/apron `refold` field is
   accepted and normalized only while reading. Loading does not rewrite storage.
9. Recovery for older scene garments is retained because Charlie has saved
   arrangements. Frozen geometry and print remain authoritative.
10. `Play.py --wifi` opts into local-network access. Default launch stays on
    127.0.0.1:8734, preserving the desktop save origin. START-HERE covers both
    Windows and macOS/Linux commands, finding the address, and stopping sharing.

The original umbrella grip coordinate is retained so a previously saved umbrella
can switch to the new construction at the same hand. Loading alone leaves its
frozen drawing intact. The new rain recipe anchors the grip directly, rather
than placing the bounding-box centre near the hand. The builder checks both
coordinates and the resulting carrying relationship.

![Current closed and open rain arrangements](a-little-rain.jpg)

The other five scene boards are identical to the reviewed versions after
normalizing the metadata field name. The rain doll, four worn garments and
scenery are also unchanged. Its new umbrella snapshot and placement are the
only drawing/arrangement changes.

## Verification environment

Node 24.22.3. The normal cloud preview could not create a WebGL context. A
separate Chromium 158 headless runner with SwiftShader executed the production
build. Its Playwright route fulfilled app asset requests directly from `dist`
because the managed preview's loopback address was not reachable from the exec
namespace. There was no second server and no app mock. The studio comparison
loaded a test bundle of the current canonical capture helper. Two older board
checks also import the installed Three.js module for independent bounds measurements.

This verifies application behavior and generated photographs in Chromium, not
ordinary HTTP caching, live Wi-Fi access, real iPad/Pencil, Safari or physical
paper. Launcher tests mock the socket and browser opening to check binding,
address preservation and refusal to open an old copy on an occupied port.

The scene-entry check now waits for the app's debounced URL update before
asserting the direct folding route. Its assertion and expected URL are unchanged.

Typecheck, the full `npm test` suite, production build and both launcher tests
pass. The ZIP runtime is `235123ba77080cb9999a303d98ee5654f7579c05`, tree
`ca7ce97cfeb8ee383d4dd000f0315e0cc766ee33`. All 23 packaged runtime files
match `dist`; the ZIP also includes its file-hash manifest and build identifier.
ZIP SHA-256: `3959b71c00705235cecbb59b061b7433869261a98e837603ad1d528e2943be98`.

An additional browser check opened the rain board saved at `f3976d2`, verified
that loading kept the old umbrella snapshot, opened the new canopy at the same
old grip, and used Undo to recover the old snapshot. All other pieces stayed
unchanged.

The delayed scene-load check could not complete: its `route.fetch()` needs a
live HTTP server rather than the file-backed transport. It failed with
ECONNREFUSED before exercising the race. No current pass is claimed for it.

The presentation reload check was corrected to compare JSON-round-tripped
state, because serialization normalizes -0 to 0. It still requires the
photographs before and after reload to be byte-identical. No app rendering or
storage behavior was changed for that test. Its phone assertion also follows
the existing Roomy check: capture sizing may scroll below contextual Refold,
but the 44px control must fit, have an unobscured centre and accept a selection.
This tests reachability, not natural touch discovery.

21 browser checks passed:

- Umbrella studio capture; A Little Rain; scene entrance.
- Refold; garment refold; print fair; design picker.
- Board; Roomy board; presentation; guide; board space.
- Fish Market scene; recital; plum; First Tracks.
- Fitted paper; worn panels; swing-coat worn panels; paper figure; bookmark.

The board check first stopped at its development-only Three.js import. It
passed in full after that exact installed dependency was made available in the
test transport. Presentation passed after the two test corrections described
above, including exact exported pixels after reload and usable phone controls.
The twenty-second check, delayed scene loading, remains environment-blocked.
No CI result is claimed for this follow-up.
