# Plum Blossom at an open pavilion

A bounded comparison following the Temple After Rain reference: a doll remains
the subject while upright paper scenery gives her somewhere to stand. Open
**Paper studies → Plum Blossom, a garden pavilion**. The published Plum scene,
main pinboard renderer, saved boards, and all original folded snapshots are
unchanged.

## Play

- Drag the capelet onto her upper body, or choose **Try the capelet on**.
- Drag her head to walk across the path and farther beneath the roof. **Walk
  beneath the roof** is the equivalent direct action.
- Pull any of the three garments off, or select it under **Choose a piece** and
  **Lay beside her**. **Put on** fits it again. The top stays tucked under the
  skirt; the capelet uses the existing fitted neckline.
- Compare **Flat arrangement** and **Shallow stage** without resetting her
  outfit or logical position. Undo, Restore opening and Photograph are available.
- Keyboard arrows move the selected doll or loose garment. The selection list
  and placement buttons reach a garment even behind a post.

## Edit without leaving the garden

Select any of the three garments, including one behind a post. **Paper square
(cm)** changes its physical square uniformly; the upper edge stays at its fitted
height. **Paper, pattern & Refold** opens the existing workshop folding table.
Change paper or **Position print**, then choose **Fold and return**. The edited
capture replaces that same garment, preserving the doll's stage position,
wearing state, garment order and loose-piece positions. Cancel leaves the garden
unchanged; one Undo restores each completed resize or refold. Flat and shallow
views share these same editable `BoardItem` records. The stage hides brass pins;
the flat view retains them.

The study owns `paper-couture:pavilion-study:1` only. It never reads or writes
the workshop's board or folding settings. Version 2 stores validated workshop garment records alongside the arrangement;
version 1 placements load with the original garments, without a load-time write.
Those are the frozen historical garments (`historicalItems()`: the classic-shouldered
top and the skirt in its earlier place), not today's scene garments, so a rebuilt
scene never changes an old save. Fresh openings use the scene's current garments:
the centred skirt and the deeper-shouldered top.
Unsupported saves and saves changed in another tab are left untouched. The
separate pinboard link still uses an explicit Plum scene invitation; it is not
needed for garden editing. Refold reuses the same-origin table and does not
change the main board or its folding settings.

## What is being compared

The pavilion has an open rear frame, a low plinth and step, two front columns,
and a quiet scored roof. `scenery.ts` keeps these as separately drawable paper
faces for later reuse. The ground is a new muted felt composition with a stone
path, a low stone and a bare branch. No flowers compete with the clothes.

Both views use those same assets. The flat arrangement draws the pavilion
behind the doll and keeps her apparent size constant; its movement is compressed
to 45 illustration pixels so a full-size doll stays below the roof. The shallow
stage uses 105 pixels of travel and a mild perspective scale, `1/(1+.14*depth)`.
The same transform carries her entire dressed silhouette. Past the front frame,
the columns can occlude her. Soft contact shadows help the feet meet the floor.

This is projected card staging, not an orbitable 3D room or simulated cloth.
The scenery stays fixed in this bounded comparison. Loose garments stay on the
foreground arrangement surface and do not independently acquire depth. Dressing
snaps to the original fitted placements rather than offering arbitrary changes
to garment pose. It is intentionally separate from general pinboard behavior.

`../plum-stage/paperDoll.ts` restores the actual Plum snapshots and uses `BoardDecor` and
`WornPanels` for the original doll and fitted necklines. It renders transparent
cards only when the worn set changes; walking simply projects that card. Picking
maps back into the original garment meshes and doll shape, rather than using
their rectangular image bounds. Opening geometry, papers, scale and arm pose come from
the existing scene; edited captures use the same renderer and worn panels. No architectural image from Temple After Rain is copied.

## Shared with the gate study

The doll renderer, garment records, paper-card fills, page style and the
interaction controller now live in `studies/plum-stage/`, shared with
[Plum Blossom at the garden gate](../gate/README.md). This study supplies its
projection, walk bounds, depth order, front-frame occluder and labels. Its
behaviour, save key and photographs are unchanged; both browser checks below
pass, and their photographs match the previous version byte for byte.

## Verification and packaging

Use Node 24, `npm ci`, `npm run typecheck`, `npm test`, and `npm run build`.
Against the production preview:

```sh
BASE_URL=http://127.0.0.1:4173/ node scripts/check-pavilion-browser.cjs
```

Set `PLAYWRIGHT_MODULE` and `CHROMIUM` if the browser tools are outside the
default installation. The script exercises real dressing/walking drags,
individual garment reachability, controls behind a post, pointer cancellation,
Undo, exact reloading and photographs, independent saves, touch input at tablet
size and a narrow phone layout. Screenshots go to `/tmp/pavilion-check` or
`OUT_DIR`. Touch is Chromium emulation, not a real iPad or Safari trial.

`node scripts/package-pavilion.mjs /absolute/path/Plum-Blossom-Pavilion.html`
builds a single offline play copy with the same source and no network assets.
Open it in a WebGL-capable desktop browser. The offline copy supports dressing
and resizing; Refold requires the hosted garden and is disabled offline.
Use the hosted version on iPad. The generated bundle is not source and should not be committed.

The editing milestone has a second production check:
`BASE_URL=http://127.0.0.1:4173/ node scripts/check-pavilion-edit-browser.cjs`.
It exercises resize/Undo, a real print change through Refold, Cancel, returning
to the dressed doll, exact reload, a subsequent unchanged refold, legacy saves,
and preservation of unrelated storage.
