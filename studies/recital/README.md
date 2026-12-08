# Before the Recital: the waiting room

A bounded study of the recital clothing decision. The Before the Recital doll,
her folded gown and coat, and her ticket stand in Diorama Lab's open waiting
room. Open **Paper studies → Before the Recital: the waiting room**. The
published Before the Recital scene, its recipe and its board are unchanged;
this study has its own save.

## Play

- She opens in the gown, with the coat resting on the bench beside her and her
  ticket pinned beside the window.
- **Next: …** steps through the four decisions: gown with the coat beside her,
  coat over the gown, coat alone, and both on the bench.
- Dress her by hand as well. Drag the coat to her shoulders to put it on. Drag
  a garment off and release it over the bench, and it rests on the seat; a
  garment released elsewhere stays where it lands.
- **Choose a piece** reaches each garment, including when the bench seat or
  the wall return covers it.
- Drag her head, or use **← →**, to walk along the floor. She stays clear of
  the bench and can step partly behind the wall return.
- Select a garment to change its **Paper square (cm)** or choose **Paper,
  pattern & Refold**. **Fold and return** brings the same piece back, worn or
  resting; **Cancel refold** leaves the room unchanged. Each is one Undo step.
- **Flat arrangement / Shallow stage**, **Undo**, **Restore opening** and
  **Photograph** work as in the other paper stage studies.

## The room

`open-waiting/` holds the unchanged **Open waiting** foreground and background
SVGs from Diorama Lab PR #2 at its corrected commit, `31ca4e5`. The window is
shifted 0.58 m toward the bench, and the wall is drawn before the bench.
[PROVENANCE.md](open-waiting/PROVENANCE.md) records the files' hashes, the
inspection of the earlier defect and its correction, and the lab self-test
(41 PASS / 0 FAIL). `npm test` fails if either file changes, or if the wall
would again be drawn over the bench.

### One scale and floor

Everything is drawn at the shared stage's scale 1. Her cut-card figure is 3.375
board units from crown of head to sole, measured in the gate study, and that
height is the lab's 1.75 m module: **285.4 px per metre**. The room's two layers
are drawn with one transform from their shared registration, with their ground
line on her floor (canvas y 860). Her measured sole stands on that line.

With her bun she measures 1.83 m, which matches the lab's figure. The bench is
1.35 m long, with its seat at 0.45 m and its back rail at 0.93 m. Loose
garments and the ticket are drawn at the same scale.

### Where the spare garments rest

A garment she takes off stands on the bench seat, propped against the
backrest. Its lower edge sits just behind the seat's front edge, so the seat
covers its hem. In the shallow stage the seat and front legs are drawn over it
and take the press there. No garment sits, drapes or tilts.

- **Alone**, a garment is centred on the backrest.
- **Together**, the gown takes the bench's far end and the coat the end nearer
  her. The coat (0.91 × 0.94 m) and gown (0.61 × 1.13 m) overlap by **0.18 m**;
  neither overhangs the seat. The gown keeps its left side and its top exposed
  above the coat, and both pick by hand (2,238 and 3,407 sample points).

**Open question: the gown alone.** Centred on the backrest, the 1.13 m gown
rises **0.63 m above the 0.93 m back rail**. Its lower half is propped, but its
upper half and one-shoulder top stand free, so it reads as a tall card balanced
on the seat. As agreed, the study shows this rather than adding furniture; see
the handoff. The coat, lower and wider, reads as resting.

### The ticket

The ticket is the workshop's own scenery mesh: the same outline, −5° tilt and
printed face, rendered once at the room's scale. It is pinned to the wall
6 cm right of the window frame, at 1.62 m, clear of her shoulders and the
coat's collar.

It draws 143 × 82 px on the 1200 px canvas, but only about 43 CSS px wide on
a 390 px phone. So its words also appear as text under the picture, from the
workshop's `SCENERY_WORDS`, and they are part of the canvas's accessible
description and label.

### Depth and picking

The wall, window, bench back and ticket stand behind her. The seat, front legs
and the 0.10 m wall return stand in front of her and of resting garments, and
the pick mask is built from those same drawn cut edges. A press where the
return or the seat covers her or a garment picks nothing. Elsewhere her head
and her clothes pick as usual.

### Adaptations

The room's shapes, colours and registration are the lab's. Two rendering
adaptations match the workshop's paper: the shared seeded grain on each cut,
and a soft card shadow in the shallow stage. A small brass pin is drawn through
the ticket's stub, as the workshop board pins it. The flat arrangement draws
the room's front layer beneath the pieces, as a pinboard would.

## Shared stage

This study reuses the shared paper stage as extended in PR #72 (`75037b0`). It
takes the configurable wardrobe, labels, workshop link, the one `primaryAction`
(the decision button), `settle` (bench resting and the walk limits) and
`foreground` (the seat and return over loose pieces and her). It has no garment
editor of its own.

One general change is a separate commit. A wardrobe may name its
`outerLayer`, which the workshop's worn panels fit at the doll's neck whenever
it is worn, over or without the gown. Plum's capelet fit is unchanged. The
pavilion, gate and rain photographs are byte-identical with that commit.

## Saves

The study owns `paper-couture:recital-room-study:1`, in the stages' version-2
arrangement format. It never reads or writes the workshop board, the
pavilion, gate or rain saves, or the Before the Recital scene. Unreadable saves,
and saves changed in another tab, are left untouched.

## Verification

Use Node 24, `npm ci`, `npm run typecheck`, `npm test` (including
`scripts/check-recital-room.ts`) and `npm run build`. Against the production
preview:

```sh
BASE_URL=http://127.0.0.1:4173/ node scripts/check-recital-room-browser.cjs
```

Also run the gate and both pavilion browser checks, which share this stage.
Set `PLAYWRIGHT_MODULE`, `CHROMIUM` and `OUT_DIR` as needed. The check drives
real pointer, keyboard, button and CDP touch input through:

- one scale and floor, the ticket's place and its words as text;
- the four decisions with bench resting, the modest overlap, and exposed edges;
- the coat dressed and rested by drag, and the return covering her with picks
  that agree;
- the selector reaching the coat behind the return;
- a 26 cm coat and a print-turned gown with Cancel and Undo;
- cancellation, exact reload and the downloaded photograph;
- untouched pinboard, pavilion, gate and rain saves;
- 1024 × 1366 and 820 × 1180 tablets, and 390 × 844 and 320 px phones.

Tablet and phone sizes and touch are Chromium emulation. No real iPad, Safari,
Pencil or physical paper was tried.

## Limits

This is one elevation with no depth travel: she walks along the floor only.
Spare garments stand on the bench as upright cards, by design. The lone gown's
support is the open question above.
