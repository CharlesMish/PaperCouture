# A paper figure on the pinboard (Claude, 2026-11-29)

Branch `claude/pinboard-figure`, stacked on `claude/figure-study`, which is stacked on
PR #54. Asked for by Charlie after Astra's go-ahead on "the shirt-and-skirt study for the
real pinboard", with one condition from Astra: once she is dressed, she must pick up and
move as one doll. Not merged or deployed. CI has not run.

![Two paper figures on the app's pinboard](two-figures.jpg)

This is the app's own pinboard, not the sketch board from the figure study. The dress,
shirt and skirt are ordinary pinned pieces.

## What changed for the person using it

- **Finish & photograph → Guide style** has a second choice, **Paper figure**. The
  outline guide becomes a cut card figure: head, hair, neck, a body silhouette, arms
  jointed at the elbow, and feet. She stands where the outline stood and is the same size.
- **Pick her up and her clothes come with her.** Drag her by any card that shows (her
  head, a hand, a foot) and every piece on her moves by the same amount. One Undo puts
  them all back. Dragging a piece of paper still moves only that paper.
- **Move guide**, the guide arrows, the arrow keys in Move guide, and **Reset guide**
  carry her clothes too.
- **Adjust guides** gains hair (bob, bun, long), head tilt, each forearm, **Face the
  other way** and **Stand straight**.
- She gets one pin at the crown of her head in the board's pin style.
- Choosing Paper figure switches on "Keep guide in photograph", because she is part of
  the picture. It can be switched off again.

With the outline, everything is as it was, including "Clothes stay in place".

## How "what she is wearing" is decided

Nothing is stored. When she is picked up, a piece is hers if

- its middle is on her (head to feet, shoulders to elbows), or
- it covers her by more than 30% of its own area, or
- it lies over one of her hands,

and no other figure has more of it. See `dollCarry` in `src/ui/pinboard.ts`. I chose this
over a saved "worn by" list because a piece taken off her should simply stop being hers,
and because it adds nothing to the saved board.

The whole doll is limited together at the board's edge, so she keeps her shape there. The
clothes do not each stop at their own edge.

## Decisions for Astra to look at

1. **Her bounds leave the forearms out** (`PAPER_FIGURE_ENVELOPE` in `src/board/decor.ts`).
   Otherwise raising an arm near the edge would push her inward and leave her clothes
   behind. The cost: a waving hand can reach into the 0.08 margin or past the board.
2. **Poses rebuild the card.** The guide's cache key gains the hair and pose for paper
   figures only. The outline's key and buffers are untouched.
3. **Stored fields.** `appearance.guideStyle?: 'outline' | 'paper'` and
   `appearance.figures?: { one|left|right: { hair?, head?, left?, right? } }`. Both are
   optional and validated in `parseBoard`. A board that never chooses Paper figure stores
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
7. **"She" in the status and hint text.** The sketch and Astra's notes say "dress her".
   Say if the app should stay neutral.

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
  and one over her hand comes along; keyboard moves and Reset guide carry clothes; pose
  and hair are stored and undone a step at a time; with two figures each carries only her
  own; a reload gives the same board; the photograph matches the scene byte for byte;
  and at 390 and 320 px there is no sideways scroll and an emulated touch drag works.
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
   Paper figure.
3. Drag the shirt and skirt onto her.
4. Drag her by the head.
