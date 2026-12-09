# Plum Blossom at the garden gate

A bounded study beside the [pavilion](../pavilion/README.md): the Plum doll and
her three folded garments at an open garden gate, with a short stone path and
quiet felt ground. Open **Paper studies → Plum Blossom at the garden gate**. The
pavilion, the published Plum scene, the main pinboard and every saved board are
unchanged.

## Play

- She opens slightly in front of the entrance, in the tucked Oat top and the
  blossom skirt, with the capelet beside her.
- Drag the capelet onto her, or choose **Try the capelet on**.
- Drag her head up to walk her through the opening, or choose **Walk through the
  gate**. Beyond it, the arrows move her along a stone landing, where she can
  stand partly behind a post.
- Change her clothes on either side. Pull a garment off by its paper, or choose
  it under **Choose a piece** and use **Lay beside her** / **Put on**. These
  controls reach a garment even when a post covers it.
- Select a garment to change its **Paper square (cm)** or choose **Paper,
  pattern & Refold**. **Fold and return** brings the same piece back to her in
  the garden; **Cancel refold** leaves the garden unchanged. Each completed
  resize or refold is one Undo step.
- Compare **Flat arrangement** and **Shallow stage**, **Undo**, **Restore
  opening** and **Photograph**.

## The gate

`sage-open-gate/` holds Diorama Lab's **Open garden gate** foreground and
background SVGs, exported unchanged from `CharlesMish/dioramalab` PR #1 at
`298c593`. That PR was open and unmerged when they were exported. Its
[provenance](sage-open-gate/PROVENANCE.md) records the preset, hashes and
export route. `npm test` fails if either file changes. Nothing here depends on
later lab work.

### Scale and ground line

The two layers share one canvas (262 × 213.67 printed mm at 1:12) and one ground
line (`data-ground-y` 207.67). They are drawn with a single transform read from
those attributes, so they stay in register and are never nudged separately.

The gate is one paper plane at stage depth 0.4. At that depth, the doll's
projected scale and sole line define the gate's metre and ground:

- Her bare cut-card figure is measured from her own render: crown 1.600 and
  sole −1.775 board units. These match the lab's reference figure (1.698 /
  −1.674) shifted by the Plum scene's −0.1 placement. That 3.375-unit height is
  the lab's 1.75 m figure module.
- In the shallow stage this gives 270.3 px per metre at the gate. The opening is
  1.45 m between the posts' inner faces and 2.15 m clear to the lintel.
- Her measured sole, not the guide's padded box, stands on the ground line at
  every depth. She recedes by `1/(1+.14·depth)` as in the pavilion.
- The flat arrangement keeps her at the gate plane's size wherever she walks,
  so it uses the same metre. Brass pins show; the gate never covers her.

### Passage and clearance

The lab's figure is a flat reference traced from the outfit's measures. It is
not proof of clearance for every resized outfit, so passage here uses the
painted doll card each time her outfit changes. That card includes hair, hands,
shoes and every worn garment, including resized or refolded captures. Faint
antialiasing (alpha ≤ 24) is ignored. She may change sides, or stand in the
gateway band (depth 0.34–0.46), only where that silhouette clears both posts
and the lintel by the lab's 3 cm margin. It is sized at the band's nearest
depth, so the margin holds anywhere in the gateway. A crossing step is guided
into the opening. An outfit too wide to pass stops her at the gate on whichever
side she is. If an outfit change leaves her in the gateway without room, she
steps sideways or back in front of the gate, and the status line says so.

Measured in the browser check (`OUT_DIR/report.json`):

| Outfit | Painted width | Room for her centre in the gateway | Lowest skirt edge above sole |
| --- | --- | --- | --- |
| Opening (top + skirt) | 0.90 m | x 506–637 px | 0.23 m |
| Capelet on, skirt 22 cm, print moved left by Refold | 0.94 m | x 517–637 px | 0.16 m |

At the right end of that room, the resized outfit clears the right post by
exactly 0.03 m and the left by 0.47 m. (Measured with the skirt's waistband
centred on her, as fresh Plum openings now start; see the
[waist fit study](../plum-fit/README.md).) Her feet stay on stone: a narrow path in
front, the threshold, and a wider landing beyond. The walk bounds keep them
there.

### Depth and picking

In the shallow stage she is drawn behind the whole gate once she is past its
plane (depth > 0.4), and in front of it otherwise. The pick mask is rasterised
from exactly the drawn cut edges (alpha > 128), excluding the soft shadow.
Where a post, the lintel, a leaf or the threshold covers her, a press picks
nothing, and the covered pixels are the gate's own. Everywhere else her
garments and head pick as usual. Loose garments lie on the foreground surface
above everything.

### Adaptations

The gate's shapes, colours and registration are the lab's. Two rendering
adaptations make it sit with the workshop's paper: each cut is overlaid with
the shared seeded paper grain, and in the shallow stage a soft card shadow is
added. The felt ground, the path and its stones are this study's own. No gate
part is redrawn or recoloured.

## Shared with the pavilion

`studies/plum-stage/` holds what both studies use: the doll renderer and picking
(`paperDoll.ts`), the garment records and save validation (`garments.ts`,
`units.ts`), the paper-card fills (`paperCards.ts`), the page style and one
interaction controller (`study.ts`). The controller covers dressing, walking,
resize, Refold and its return, Undo, cancellation, saving and photographs.
Each study supplies only its projection, walk bounds, depth order, occluder
and labels. There is no second garment editor.

## Saves

The gate owns `paper-couture:gate-study:1` only. It uses the pavilion's
version-2 arrangement format: validated workshop garment records plus doll and
loose-piece positions. It never reads or writes the pavilion's save, the
workshop board or its folding settings. Unreadable saves, and saves changed in
another tab, are left untouched.

## Verification

Use Node 24, `npm ci`, `npm run typecheck`, `npm test` (which now includes
`scripts/check-gate.ts`) and `npm run build`. Against the production preview:

```sh
BASE_URL=http://127.0.0.1:4173/ node scripts/check-gate-browser.cjs
BASE_URL=http://127.0.0.1:4173/ node scripts/check-pavilion-browser.cjs
BASE_URL=http://127.0.0.1:4173/ node scripts/check-pavilion-edit-browser.cjs
```

Set `PLAYWRIGHT_MODULE` and `CHROMIUM` as needed. The gate check drives real
pointer drags, keyboard, buttons and CDP touch through:

- the shared scale and ground line, dressing, walking through the opening and back;
- post occlusion against picking, and the controls reaching garments behind a post;
- changing clothes beyond the gate, a 22 cm resize and a print Refold with Cancel and Undo;
- gateway clearance with that outfit, pointer cancellation, exact reload and the downloaded photograph;
- isolated saves, a 1024 × 1366 and 820 × 1180 tablet, and a 390 × 844 and 320 px phone.

Photographs and screenshots go to `OUT_DIR` (default `/tmp/gate-check`). Tablet
and phone sizes and touch are Chromium emulation. A real iPad, Pencil, Safari
and physical paper remain untried.

## Limits

This is projected card staging, not an orbitable 3D garden or a hinged gate.
The leaves stay open. The gate is one plane, and she cannot walk beside it
outside the posts. Loose garments do not acquire depth. Dressing snaps to the
original fitted placements, as in the pavilion.
