# Shared stage ownership and extension

The gate PR #71 extracted this controller from the pavilion. The rain study
extends that same controller; it does not add another editor. Existing Plum
callers use the same defaults and save records.

For the parallel recital study, supply `StageScene.wardrobe` with a fresh
`BoardState` and an ordered, unique list of part keys matching its items. The
keys must not include `doll`. Supply labels and the appropriate workshop link.
The renderer uses the board's actual doll pose, folded captures, tilt, and worn
panels. Capture extents can be widened for tall held pieces. Name a coat or
capelet part as `outerLayer` to fit it at her neck whenever it is worn, over or
without the layers beneath (the recital coat). `fitCapelet: true` is the legacy
spelling of `outerLayer: 'capelet'`; Plum keeps that fit by default, and other
wardrobes have none unless they name one.

Optional extension points:

- `primaryAction`: one study action (rain's open/close), using the shared Undo,
  validation and saving path. Existing capelet controls keep their behavior.
- `replacement`: adjust the anchor of a replaced capture after resize or Refold.
  Rain preserves the tilted umbrella grip; it does not change the fold engine.
- `validate`: reject an edit before saving. Refold stays open with the reason,
  so the player's work is not discarded. Ordinary edits restore their prior
  arrangement on rejection.
- `foreground`: draw fixed scenery over both loose pieces and the doll. When
  supplied, `occludes` also blocks picks on loose pieces beneath that scenery.
- `drawLoose` and `coversLoose`: `draw` receives `drawLoose(part)`, so a scene
  can set one loose piece among its own layers, such as a garment hung on a
  wall behind furniture; the controller then skips it. `coversLoose` says
  where scenery drawn over that piece takes the press instead. The recital
  waiting room hangs its gown this way, behind the bench back.

A scene remains responsible for its opening, save validation and unique key,
projection, walking limits, scenery, and inspection data. The selector always
reaches its garments even when scenery hides their pixels.

Astra's rain work owns `studies/rain/`, its focused browser check, and its notes.
The generic extension is a separate commit based on gate head `33f7771` for
Claude to reuse in recital. Keep integration with other branches explicit;
do not replace their copies of these files wholesale.

The editable-scenes integration owns the paired-accessory controls in
`study.ts` and the reusable `cutScenery.ts` capture helper. A linked pair is
matched through the pinboard's existing matcher after resize or Refold, in the
same transaction. Scenes with held mittens should preserve their centres in
`replacement`, as First Tracks does. Matching never copies the other's angle.

## Personal prints and the lookbook

The controller loads local papers before it constructs a scene. Its returned
`redraw` and `select` methods queue work until the first frame is ready. Keep
the scene's wardrobe order stable and replace item captures immutably. Both
the scene proof and the saved look use the normal stage projection. The
lookbook calls the scene's own reader and validation before restoring a look.

A scene with its own lighting can supply `lighting.value` and `lighting.set`.
Return a stable string and ignore unknown values. The lookbook stores this
choice alongside the arrangement. A spare kept off the stage can supply
`hiddenLoose` so it is reachable through the selector without taking clicks.
The Bookshop uses both hooks. Static scenery sets can instead register in
`studies/atmosphere` and draw a cached background through `scenicPaper`.
