# A paper doll on the pinboard (Claude, 2026-11-29; second pass the same day)

Branch `claude/pinboard-figure`, stacked on `claude/figure-study`, which is stacked on
PR #54. Asked for by Charlie after Astra's go-ahead on "the shirt-and-skirt study for the
real pinboard", with one condition from Astra: once she is dressed, she must pick up and
move as one doll. Not merged or deployed. CI has not run.

![Two paper figures on the app's pinboard](two-figures.jpg)

This is the app's own pinboard, not the sketch board from the figure study. The dress,
shirt and skirt are ordinary pinned pieces.

## What changed for the person using it

- **Finish & photograph → Guide style** has a second choice, **Paper doll**. The
  outline guide becomes a cut card figure: head, hair, neck, a body silhouette, arms
  jointed at the elbow, and feet. She stands where the outline stood and is the same size.
- **Pick her up and what she wears and holds comes with her.** Drag her by any card that
  shows (her head, a hand, a foot) and every piece on her moves by the same amount. One Undo puts
  them all back. Dragging a piece of paper still moves only that paper.
- **Move doll**, the doll arrows, the arrow keys in Move doll, and **Reset doll** carry
  her clothes too.
- **Adjust guides** gains hair (bob, bun, long), head tilt, each forearm, **Face the
  other way** and **Stand straight**.
- She gets one pin at the crown of her head in the board's pin style.
- Choosing Paper doll switches on "Keep doll in photograph", because she is part of the
  picture. It can be switched off again.

With the outline, everything is as it was, including "Clothes stay in place".

## Second pass: the clutch

Astra read `dollCarry` on e3b121f and asked for one test before any more scenes: dress
both dolls, put a little clutch between their hands, and have each step away in turn.
The clutch should change hands easily and the friend's skirt should stay put. The brief:
*two friends meet at the Saturday market; one brought the other a little folded clutch.*

![The clutch between their hands](market.jpg)

**Her reading was right, and it was worse than a tie.** I reproduced it in the running
app before changing anything. With the friends 1.7 units apart and the clutch squarely
on one doll's hand, the *other* doll took it, because her rectangular bounds held more
of the clutch's bounding box. Only when both overlaps were exactly zero could either
doll take it.

### How it is decided now

Nothing is stored. When a doll is picked up, each piece is one of:

- **Worn.** Its middle is on a doll's body, or half of it is. "Body" is shoulders to
  hips, head to feet (`PAPER_FIGURE_BODY`), which is narrower than her bounds. If two
  dolls could wear it, the one with more of it does. A worn piece is never taken by a
  hand, so a hand resting on a friend's dress takes nothing.
- **Held.** Nobody wears it, and its own paper lies over one of her hands. This is a
  ray through the paper at the hand's middle and four points toward its edge, not a
  bounding box. A piece in both dolls' hands goes with whichever doll is picked up.
  That is the hand-over: bring them together, then decide who steps away with it.
- **Neither.** It stays where it is.

The status line names a held piece, so a hand-over can be seen to have happened: "She
moved with the 2 pieces she is wearing and the Envelope clutch in her hand."

![She steps away with it](handoff.jpg)

The whole doll is still limited together at the board's edge, so she keeps her shape.

### Also in this pass

- **Doll wording**, as Astra suggested. While the guide is a paper doll the controls
  read Move doll, Done moving doll, Reset doll, Doll left/right/up/down, Adjust dolls,
  Doll 1 and Doll 2, and Keep doll in photograph. The style is named Paper doll. The
  outline keeps every one of its own labels.
- **Settled by Astra and Charlie:** a waving hand may cross the board's edge, and "she"
  stays.

### What I found about room

Two dressed dolls reaching for each other need about 4.2 of Roomy's 4.64 usable units
of width. A spare garment (a shirt is about 1.6 wide) does not fit beside them. There is
about 1.8 of spare height, so it fits above their heads or below their feet. Making the
dolls smaller does not help, because the clothes keep their size. That matters for the
first scene, which wants a spare piece set to one side.

## Decisions for Astra to look at

1. **Her bounds leave the forearms out** (`PAPER_FIGURE_ENVELOPE` in `src/board/decor.ts`).
   Otherwise raising an arm near the edge would push her inward and leave her clothes
   behind. The cost: a waving hand can reach into the 0.08 margin or past the board.
   *Settled: Astra and Charlie prefer the cropped fingertip.*
2. **Poses rebuild the card.** The guide's cache key gains the hair and pose for paper
   figures only. The outline's key and buffers are untouched.
3. **Stored fields.** `appearance.guideStyle?: 'outline' | 'paper'` and
   `appearance.figures?: { one|left|right: { hair?, head?, left?, right? } }`. Both are
   optional and validated in `parseBoard`. A board that never chooses Paper doll stores
   neither. Choosing Outline again removes `guideStyle` and keeps `figures`.
4. **An older build reading a newer board.** `parseBoard` on `main` does not reject
   unknown keys on `appearance`, so a board saved here still opens there, as an outline.
   I checked this by running the earlier `parseBoard` on a board saved with a paper
   figure. I did not open such a board in an older build of the whole app.
5. **Her proportions are a doll's**, taken from the figure study: a large head, and a
   body narrower than the clothes. They suit the 18 to 24 cm squares the looks use. Two
   figures in full skirts fill the standard board; Roomy is the place for a pair.
6. **The elbow is fixed** where a short sleeve ends, and only the forearm turns. That is
   right for the camp shirt. A long-sleeved piece covers the arm instead.
7. **"She" in the status and hint text.** *Settled: "she" stays; the controls say doll.*
8. **A short step does not let go.** The clutch is about half a unit wide. After a step
   of 0.2 the friend's hand is usually still on it, so both still hold it and either
   can take it next. I think that is right, but it means "who has it" is only settled
   once they are properly apart.
9. **A clutch pressed against a friend's body is hers.** Its middle is on her body, so
   she wears it, and the hand that put it there no longer takes it back by stepping away.

## What is not here

- **The worn kimono.** Its body and sleeves are still sketches in `experiments/figure/`.
  They need to become app designs first, and that wants Astra's eye on the folds.
- **Lean.** In the sketch each figure leans a few degrees toward the other. On this
  board a lean would have to turn her clothes about her neck, and a piece's tilt stops
  at 12°. Head tilt and one arm carry the moment for now.
- **Arms in front of clothes.** Card lies under all paper, as the outline does.

## Files

- `src/board/model.ts`: `FigureLook`, `guideStyle`, `figures`, validation, deep copy.
- `src/board/decor.ts`: `makePaperFigures`, `PAPER_FIGURE_ENVELOPE`; the outline's layout
  arithmetic moved into `figureLayout`, shared by both styles.
- `src/board/presentation.ts`: builds either style, `guideAt`, `guideRegion`,
  `guideHands`, the figure's pin.
- `src/ui/pinboard.ts`: Guide style, pose controls, pick-up, `dollCarry`, `applyDoll`.
- `src/styles.css`: two rules for the pose controls.
- `scripts/check-paper-figure.ts` (in `npm run check:board`, so in `npm test`).
- `scripts/check-paper-figure-browser.cjs` (not in `npm test`, like the other browser
  checks).

## What was tested, and how

Node 22.23 in a Linux container, headless Chrome with SwiftShader. Not Node 24.

- `npm run typecheck`, `npm test`, `npm run build`: pass. `check-guide-geometry.ts`
  still matches the frozen 6284b4e outline buffers, so the outline is bit-for-bit the same.
- `scripts/check-paper-figure.ts`: 198 card parts stay inside one envelope across hair
  and pose; 486 constrained placements fit both boards; 11 malformed records rejected;
  an earlier board reads and copies unchanged.
- `scripts/check-paper-figure-browser.cjs`: passes against the dev server and against a
  production preview. It pins the *Fish Market Saturday* skirt and shirt through the app's
  own buttons, then checks: the outline is unchanged; pick-up by the head moves all three
  by one amount; one Undo restores them; the edge keeps the doll rigid; a cancelled drag
  restores everything; dragging paper moves only paper; a piece set aside stays behind
  and one over her hand comes along; keyboard moves and Reset doll carry clothes; pose
  and hair are stored and undone a step at a time; with two figures each carries only her
  own; a reload gives the same board; the photograph matches the scene byte for byte;
  and at 390 and 320 px there is no sideways scroll and an emulated touch drag works.
  Second pass adds Astra's test, through the app's own buttons: both dolls dressed, a
  clutch between their hands, one steps away with it, comes back, and the other steps
  away with it, with nothing the other wears moving either time. It also checks that a
  clutch on one hand stays with that hand when the other doll's bounds hold more of it,
  that a hand on a friend's dress takes nothing, and that the doll labels replace the
  guide labels.
- **The existing pinboard browser checks could be run this time.** They only needed
  Chrome's `--no-sandbox` in this container, which I added through a small Playwright
  wrapper outside the repo. With this change: `check-board-browser`,
  `check-board-stacking-browser` and `check-board-space-browser` pass against the dev
  server; `check-board-review-browser` and `check-roomy-board` pass against a production
  preview. The same five pass on the commit before this one.
- `check-companion-browser.cjs` still could not be run: it needs a frozen baseline build.
- **Not tested:** a real phone, real touch, Safari or Firefox, CI, Node 24. Nothing here
  has been cut from card or folded.

## To try it

1. Finish and pin a shirt and a skirt (the Sardine run guest look is the one pictured).
2. Finish & photograph → Surface: Natural cork → Outfit guide: One figure → Guide style:
   Paper doll.
3. Drag the shirt and skirt onto her.
4. Drag her by the head.
