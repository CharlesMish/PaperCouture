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

The study owns `paper-couture:pavilion-study:1` only. It never reads or writes
the workshop's board or folding settings. Its link back to the workshop uses
the explicit Plum scene invitation. Refolding, paper changes and resizing are
still workshop operations; they are not implemented a second time here.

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

`paperDoll.ts` restores the actual Plum snapshots and uses `BoardDecor` and
`WornPanels` for the original doll and fitted necklines. It renders transparent
cards only when the worn set changes; walking simply projects that card. Picking
maps back into the original garment meshes and doll shape, rather than using
their rectangular image bounds. Geometry, papers, scale and arm pose come from
the existing scene. No architectural image from Temple After Rain is copied.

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
Open it in a WebGL-capable desktop browser; a web-served version is preferable
on iPad. The generated bundle is not source and should not be committed.
