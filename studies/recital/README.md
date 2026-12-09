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
  coat over the gown, coat alone, and both set aside.
- A gown she takes off hangs from a small wall clip above the bench; the coat
  rests on the bench.
- Dress her by hand as well. Drag the coat to her shoulders to put it on.
  Release the gown with its strap near the clip and it hangs there; release a
  garment over the bench and it rests on the seat. A garment released
  elsewhere stays where it lands.
- **Choose a piece** reaches each garment, including when the bench, the clip
  or the wall return covers it.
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

### Where the spare garments go

**The coat** rests on the bench. It stands on the seat, centred on the
backrest, with its lower edge just behind the seat's front edge, so the seat
covers its hem. In the shallow stage the seat and front legs are drawn over it
and take the press there. No garment sits, drapes or tilts.

**The gown** hangs from a wall clip above the bench. The clip's jaw grips the
gown's upper paper edge, its one-shoulder strap, at 2.12 m, left of the window.
The gown always takes that hanging position, upright and held at that point.

- At its 24 cm square, the hem hangs 6 cm above the 0.93 m back rail.
- Resizing or refolding keeps the support the garment had before. The study
  notes how a replaced garment was held, from its old capture: on the clip, on
  the bench, or free. It then restores that same support for the new capture.
  A hung gown keeps its grip at any size, a resting coat stays on the seat, and
  a free gown stays where it was. The hem goes wherever the new length takes it.
  At 28 cm it hangs 13 cm behind the bench back, which is drawn over it; at
  8 cm the strap would move about 113 px, beyond the clip's 90 px reach, and it
  is still held.
- The 90 px reach applies only to ordinary moves, such as a drag or arrow nudge
  toward the clip. A gown laid aside by the selector goes to the clip at its
  current size.
- When both garments are off, the coat on the bench stands in front of the
  gown, and the gown's upper 0.75 m shows above it.
- Both keep exposed edges that pick by hand (1,378 and 3,403 sample points),
  and **Choose a piece** reaches each.

An earlier version stood the gown on the bench too. Its top rose 0.63 m above
the back rail, so it read as a card balanced on the seat; the clip replaces
that.

### The wall clip, an additional scenery piece

The clip is this study's own small piece, not part of Diorama Lab's export:

- a brass spring-clip jaw, 24 × 16 px (about 8 × 6 cm), standing 4 px above
  the paper edge and biting 12 px over it;
- a wire handle and a dark pin into the wall above it.

It is drawn in `scenery.ts`, on the wall between the gown and the bench back.
In the shallow stage its jaw is drawn over the strap and takes the press there.
In the flat arrangement it is drawn over the pieces, as a pinboard pin would be.

To put the gown between the wall and the bench back, the study draws the
background export in two runs from the same file and transform: wall and
window, then the bench back, in the file's own order. The lab's files are
unchanged; `npm test` still checks their hashes.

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
takes the configurable wardrobe, labels, workshop link and the one
`primaryAction` (the decision button). It also uses `settle` for the clip, the
bench and the walk limits, and `foreground` for the seat and return over loose
pieces and her. It has no garment editor of its own.

Three general shared-stage changes are their own commits:

- A wardrobe may name its `outerLayer`, which the workshop's worn panels fit
  at the doll's neck whenever it is worn, over or without the gown.
- That fit asks for the configured garment by its item id, so a future
  wardrobe with several outer garments fits the right one.
- `draw` receives `drawLoose(part)`, and an optional `coversLoose` lets
  scenery drawn over that piece take the press. This is how the gown hangs
  behind the bench back.

Plum's capelet fit is unchanged. The pavilion, gate and rain photographs are
byte-identical with these changes.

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
- the four decisions, the gown hung by its strap and the coat on the bench,
  exposed edges, the clip jaw and seat edge taking presses;
- attachment through large changes: an 8 cm and a 30 cm gown, each with Undo
  and reload; a 30 cm coat still seated; a free gown left free by a resize; a
  gown resized while worn, then laid aside;
- a 28 cm gown keeping its grip, with the bench back drawn over its hem;
- the coat dressed and rested by drag, the gown hung by drag, and the return
  covering her with picks that agree;
- the selector reaching the coat behind the return;
- a 26 cm coat and a print-turned gown with Cancel and Undo;
- cancellation, exact reload and the downloaded photograph;
- untouched pinboard, pavilion, gate and rain saves;
- 1024 × 1366 and 820 × 1180 tablets, and 390 × 844 and 320 px phones.

Tablet and phone sizes and touch are Chromium emulation. No real iPad, Safari,
Pencil or physical paper was tried.

## Limits

This is one elevation with no depth travel: she walks along the floor only.
The coat stands on the bench and the gown hangs from the clip as upright cards,
by design; neither sways or drapes.
