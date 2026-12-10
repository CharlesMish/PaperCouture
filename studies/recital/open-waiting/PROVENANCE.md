# Open waiting room: provenance

These two files are the unchanged **Open waiting** exports of Diorama Lab's
recital waiting nook, from its corrected revision. They are vendored so the
study depends on neither unmerged nor later lab work.

| | |
| --- | --- |
| Source repository | `CharlesMish/dioramalab` |
| Pull request | #2, "feat: add a recital waiting nook" (open, stacked on #1, not merged when vendored) |
| Asset commit | `31ca4e548497d6bfb30f706b638e135140121ec0`, "fix: set the waiting nook in front of its wall" |
| Source file | `index.html`, git blob `4f28c62ff223cfccc1d42ce307c3d338217f29a4` |
| Files | `examples/recital-nook/open-background.svg`, `open-foreground.svg` at that commit |
| Recipe | `open-recipe.json`: return 0.10 m, window 0.82 × 1.50 m, sill 0.72 m, window shift −0.58 m (toward the bench) |
| Papers | wall `#e7e2d4`, frame `#8b7b5c`, bench timber `#c4bba6` |
| Print scale | 1:12: one SVG unit is one printed millimetre, 83.33 mm per metre |
| Shared registration | both layers: `viewBox="0 0 335.3667 224.5"`, `data-ground-y="218.5"`, `data-craft-scale="12"`, span 3.8804 m |
| Vendored | 8 December 2026 |

```text
dfeb65fbaea0846b76559d7c91b3061d1b3f2fdffe0e7b9e0b5e6b670901d617  open-background.svg
a50931958c3af1076273db3cca576aa19b1a1b512f6748933be8debcec4a9792  open-foreground.svg
```

`npm test` (via `scripts/check-recital-room.ts`) fails if either file changes,
or if the wall would again be drawn over the bench.

## Inspection before integration

The earlier head, `ffa49a1`, emitted the bench back before the opaque wall
face, so every bench-back part was painted over. At `31ca4e5` the wall face is
element 0 of the background, and the bench's rear legs, posts, rails and three
slats follow it as elements 10–18.

Both layers were rendered alone and stacked here, alongside the lab's own
`open-stacked.svg`; the backrest shows in each. The lab self-test at this
commit reports 41 PASS / 0 FAIL, both here and in Astra's independent rerun.

## What the layers hold

- **Background**: the wall face and its edges, the tall window (opening, frame,
  sill, sill edge, mullion), and the bench back: rear legs, back posts, top and
  lower rails, three slats.
- **Foreground**: the bench's front legs, seat front, seat top and two bolts,
  and the 0.10 m wall return with its edge.

The study draws both layers with one transform from this registration. To
hang the gown behind the bench back, it draws the background file in two runs,
wall and window and then the bench back, in the file's own order. The small
wall clip that holds the gown is the study's own scenery piece, not part of
these exports. Nothing
is nudged, redrawn or recoloured; see the [study notes](../README.md) for the
fit and the two rendering adaptations. The lab's reference photograph places
the spare coat beside her as a free card; that is not this study's arrangement.
