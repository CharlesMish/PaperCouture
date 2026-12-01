# Paper dolls and scenes on the pinboard (Claude, 2026-11-29 and 30)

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

## Third pass: Fish Market Saturday, a scene to open

Go-ahead from Astra and Charlie: author the scene as a short recipe, ship the finished
board it produces, and let the player change everything once it opens.

![The scene as it opens](scene.jpg)

### For the person using it

- The pinboard has **Open a scene**, under Pin current piece. It lists *Fish Market
  Saturday* with its one-line story.
- On an empty board it opens in one click. The empty board is always reachable from
  "View board (0/12)", so nothing has to be folded first.
- With pieces on the board it asks: **Replace current board** or **Keep my board**.
  Replacing is one change and one Undo brings the arrangement back. The note beside the
  buttons says Undo lasts until the page is reloaded, because Undo is kept in memory.
- It opens on Roomy cork with both friends dressed and the clutch in both their hands.
  From there it is an ordinary board, saved as you play. Reloading brings back whoever
  went home with the bag.

![She went home with it](went-home.jpg)

### How a scene is made

- `src/scenes/fish-market-saturday.recipe.json` is the readable part: board, each
  doll's place, hair and pose, and each piece's fold, paper, turn, square and place. A
  piece is `"on"` a doll (its middle on her centre line) or `"between"` two dolls (midway
  between their near hands).
- `scripts/build-scene.cjs` prepares it. In a fresh browser it folds and pins every piece
  through the app's own buttons, places everything, and refuses to write the board
  unless each doll stands where the recipe says, every piece is on the board and
  centred, and each doll wears and holds exactly what the recipe gives her.
- `src/scenes/fish-market-saturday.board.json` is the result, an ordinary saved board of
  173 kB. It is fetched only when the scene is opened (its own file in the build,
  13 kB gzipped).
- `build-scene.cjs <id> --check` rebuilds and compares. The build is repeatable: the
  shipped file matched byte for byte when rebuilt on the dev server and on a production
  preview.

### Charlie's circles: the fit

Two different things were wrong in the picture he marked.

1. **The arm left her shoulder outside the shirt.** I measured the camp shirt's real
   outline on the board. The card arm ran 0.03 to 0.05 outside the sleeve's top edge all
   the way down. The shoulder and elbow are now inside the sleeve
   (`DOLL.shoulder`, `DOLL.elbow`), and the card shoulders are a little narrower, so the
   forearm comes out of the sleeve instead of lying over it.
2. **The skirt and shirt sat left of her.** That was my test, which placed them with
   0.08 nudges. The recipe centres each piece on its doll and the build fails if any is
   more than a millionth of a unit off.

The outfit keeps the look's own squares, 21.6 and 24 cm. The recommended 18 and 20 cm
show more leg, but the shirt is then too narrow for her shoulders (right, below). I
stayed with the look's sizes; this is a taste call for Charlie.

![The look's sizes, and the recommended sizes](sizes.jpg)

### Also changed

- The worn-or-held rule moved, unchanged, into `src/board/carry.ts` so the shipped
  scene can be checked without a page.
- Her bounds are narrower (0.68 from 0.74) now that the elbows are closer in, and long
  hair is a little shorter so it stays inside them at a full head tilt. The unit check
  caught the hair when I narrowed the bounds.
- The scene stands the friends so each has room to step clear of the clutch. With the
  first positions the fish-shirt doll met the board's edge while her friend's hand was
  still on the bag.

### For Astra

10. **Where the opener lives.** *Settled in the fourth pass: on the fresh board itself.*
11. **Undo after Replace lasts until reload.** That is how every Undo on the board
    works. The saved board itself is replaced at once.
12. **Opening gives each piece a new id**, so opening twice never collides.
13. **The doll's arms moved.** A board saved from this branch before today with a piece
    in her hand may find the hand a few hundredths away. Nothing merged is affected.
14. **No snapping.** Clothes dropped by hand still land wherever they are dropped. A
    gentle pull to her centre line would make hand-dressed dolls fit as neatly as the
    scene does. I have not built it.

## The First Plum Blossom: the scene (2026-11-30)

Charlie thought the top might be a little long. Astra's brief: show tucked and
untucked once, then build the one-skirt scene with the blossom at her hip, the spare
capelet, and one bare twig, which stays bare after she is dressed.

### Tucked or untucked

![Untucked, tucked, and the smaller top](plum-tucked.jpg)

The same doll and pieces, with and without the capelet. "Tucked" only changes which
piece is pinned first: the top, then the skirt over its hem. The third column is the
other way to shorten the top, the 14.4 cm square the app already offers, raised so its
neckline is where the 18 cm top's is.

- **Untucked** hides the skirt's waistband and leaves a wide band of oat under the
  capelet.
- **Tucked** shows the waistband and keeps the shoulders as they were. Under the
  capelet only a sliver of oat shows.
- **The 14.4 cm top** ends at the waist too, but it is narrower, so her card shoulders
  show past it.

**I built the scene tucked.** That is my call from the comparison; the recipe's order
of pieces is the only thing to change if untucked is preferred.

One thing tucking brings out: the waistband carries a small stray petal from the
print, near its left end. Untucked, the top covered it.

### What was built

![As it opens, and with the capelet on](plum-scene.jpg)

- `src/scenes/the-first-plum-blossom.recipe.json` and its board (70 kB, 6 kB gzipped).
  Doll in the middle; top (18 cm, Oat linen), then skirt (20 cm, Plum scatter), then the
  capelet (18 cm) laid at her right; one twig at her left.
- **Named print placements.** A piece with `"placement": "Blossom on the wrap"` takes
  that suggested starting point through the Position print dialog when the scene is
  built. The scene check then compares each face of the pinned piece with
  `startingPoints.ts`.
- **A bare twig in the scenery kit:** a stem and five shoots in dark card, about her
  height, standing on the same ground as her sandals. Nothing in the scene adds to it.
- Opening: "The First Plum Blossom is open. Where do you want the eye to find the
  flower? She has one at her hip. Try the capelet on for a second. The twig beside her
  stays bare: she has bloomed first."
- **The fresh board lists three scenes.** Each is now a button with its story under
  it, so the card is shorter. It fits at 320 px with little to spare; a fourth scene
  will scroll inside the card there.

### Checked

- `plumBlossom` in `scripts/check-scenes.ts`: top, skirt, capelet in that order; one
  skirt, carrying "Blossom on the wrap"; the capelet 0.19 clear of her hand; one twig
  and no other scenery, a stem and five shoots, on her ground, 0.17 from her skirt and
  on the other side from the capelet; with and without the capelet she takes exactly
  what she wears and her head and hands show; the capelet ends above the skirt.
- `scripts/check-plum-browser.cjs`, on the dev server and a production preview: the
  opening line; the top is behind the skirt where they overlap; she carries two pieces
  as it opens and three with the capelet dragged on; the twig never moves and nothing
  is added to it; the photograph matches the screen byte for byte; a reload keeps her
  dressed; the capelet comes off again; the picker says "Bare twig" with no description.
- All three shipped boards are exactly what their recipes build. The Fish Market and
  recital checks, the paper doll check and the five existing pinboard checks pass.

### For Astra

25. **Tucked is the scene's default**, by pinning order. A player can untuck with Bring
    forward on the top.
26. **The stray petal on the waistband.** It is the paper's own scatter. It could be
    moved off the band only by a different print placement, which would also move the
    blossom.
27. **The capelet's flower is at chest height**, not on the shoulder, as noted in the
    first comparison.
28. **The card of scenes is nearly full on the narrowest phones.**

## The First Plum Blossom: a first comparison (2026-11-30)

Astra called Before the Recital settled and asked for one comparison before the next
scene: the same doll on plain cork wearing the wrap skirt with the blossom visible,
then wearing the capelet with the blossom up at her shoulder. **Nothing is built: no
scene, no recipe, no twig.** No app code changed for this.

![Three looks on one doll](plum-comparison.jpg)

Pinned through the app at each design's usual size, each taking the paper's own
suggested placement from `startingPoints.ts` through the Position print dialog:

- Cross-wrap top, Oat linen, 18 cm.
- Wrap skirt, Plum scatter, 20 cm, "Blossom on the wrap".
- Open-front capelet, Plum scatter, 18 cm, "Blossom on one front".
- For the third look only, a second wrap skirt folded as the paper is drawn.

Roomy cork, one doll at the centre, bob, head -6, both forearms at 12. Each piece's
middle above her origin: skirt -0.60, top 0.37, capelet 0.53. Pinned in that order.

What I found:

1. **The skirt's blossom sits at her hip**, on the pale wrap, above the dark triangle of
   the paper's reverse at the hem.
2. **The capelet's blossom sits on one front at chest height**, a little below the
   shoulder rather than on it.
3. **Worn together they make two flowers**, hip and chest, on a diagonal. The capelet
   covers the top, not the skirt, so the skirt's blossom stays in the picture. That
   blurs the scene's question.
4. **A skirt folded as the paper is drawn shows no blossom at all.** Under the capelet
   that leaves one flower. So where the flower is, or whether the skirt has one, is
   decided at the folding table, which is the reason Astra wanted the player to have
   for going back there.
5. **The cross-wrap top is the right quiet top.** The boat-neck top is wider than the
   capelet and shows at both sides beneath it. Oat linen's dusky reverse shows in the
   top's V.
6. **No change to the doll was needed.** The capelet covers her arms to the elbow and
   her forearms and hands show below it. She carried every piece she wore in each look.
7. **Room.** With her in the middle, a spare capelet fits to one side and leaves the
   other side for a twig.

The choice this leaves for the scene:

- **One skirt, with its blossom.** Trying the capelet then gives two flowers.
- **Two skirts**, one with the blossom and one without, so each look has one flower.
  That is four garments and less room.
- **A skirt with no blossom to start**, and the capelet to try: she begins with no
  flower and the first one arrives at her chest.

## Before the Recital: the scene (2026-11-30)

Charlie's brief after the first look: build the one-doll scene with the gown on, the
coat laid out to her right, and the pose from the photographs; pin one small torn
ticket in the cork above the spare outfit ("Evening recital · Admit one"); let the
opening ask *What will she wear tonight?*; try all three looks, then pick her up and
check that she carries exactly what she was dressed in.

![The three looks](recital-three-looks.jpg)

Left to right: as it opens in the gown; the coat on over the gown; the coat alone with
the gown laid where the coat was. Each was reached by dragging on the board and saved
with the Photograph button.

![The ticket](recital-ticket.jpg)

### What was built

- `src/scenes/before-the-recital.recipe.json` and its board (130 kB, 11 kB gzipped,
  fetched only when opened). The placements are the ones from the first look.
- **One-doll scenes.** A recipe's `dolls` is `one`, or `left` and `right`.
- **Laid-out pieces.** A piece with `"on"` and `"laid": { "x": … }` opens beside her at
  the height she would wear it. The build fails if she would carry it.
- **A ticket in the scenery kit**, small, torn down its right edge, a little askew,
  pinned through its blank stub. Its words are drawn on its face. It can be pinned on
  any board from Scenery → Add.
- **Each scene has an opening line.** The status says the title, the story, then a
  hint from the recipe. For this one: "Before the Recital is open. What will she wear
  tonight? Take a look off, lay it down and try another. Pick her up by her head and
  she carries what she is wearing."
- **The fresh board lists both scenes.** The card never grows past the board; on a
  320 px phone it is more compact.

### The three looks, checked

By real drags in `scripts/check-recital-browser.cjs`, on the dev server and a
production preview:

1. **The gown** (as it opens). Picked up by her head, she carried the gown and left
   the coat.
2. **The coat over the gown.** The coat dragged onto her. She carried both.
3. **The coat alone.** The gown pulled out by the hem that shows below the coat and
   laid where the coat had been. Picked up by the hand that shows below the sleeve, she
   carried the coat and left the gown.

The ticket did not move in any of them. Then: the saved photograph matched the screen
byte for byte with the ticket in it; a reload kept her in the coat and printed the
ticket again; the gown went back on under the coat and the coat lifted off by its
collar.

Without a browser, `recital` in `scripts/check-scenes.ts` reads the shipped board and
holds: the spare coat lies 0.33 clear of her hand; the ticket is 0.31 above it, over
it, small, and clear of her; the gown is pinned first; in each look she takes exactly
what she wears; the gown's hem shows 0.32 below the coat; and her head and both hands
show in every look, so she can always be picked up.

### For Astra

21. **The ticket's words are part of the kit**, not the board: "Evening recital" and
    "Admit one" (`TICKET_WORDS`). A second ticket with other words needs a field on
    the scenery piece. *Astra: keep. The piece is now named "Recital ticket" in both
    pickers.*
22. **The words are drawn text.** They use Georgia where the device has it and its
    serif otherwise, so the lettering will differ a little between devices. *Astra:
    keep the device's serif, and say the words too. Done: "Evening recital. Admit one."
    is the picker entry's accessible description, a visible line under the chosen
    piece, part of the status when a ticket is pinned, and part of the board canvas's
    description ("Pinned behind the dolls: Recital ticket, which reads …"). It is made
    from the words that are drawn (`SCENERY_WORDS`), so the two cannot drift apart.
    The recital check reads the name and description the browser itself computes.
    Checked in Chromium only; I have not listened to it in a screen reader.*
23. **The coat always lies over the gown**, from pinning order. Bring forward can
    change that. *Astra: keep.*
24. **One spare place.** The second garment only has room at her right. Laying both
    garments down leaves them overlapping, which still works: each has edges showing.
    *Astra: keep.*

## Before the Recital: a first look (2026-11-30)

Astra called Fish Market Saturday settled and asked for one step toward the next scene
before any of it is built: the recital doll on plain cork in each Kintsugi Celadon
outfit, same scale and pose, looking at where the bare arm meets the gown, where the
hands come out of the coat, and whether either garment is easy to pick up by an edge
that shows. **Nothing is built yet: no scene, no recipe, no ticket.** No app code
changed for this.

| In the gown | In the coat-dress |
| --- | --- |
| ![Gown](recital-gown.jpg) | ![Coat-dress](recital-coat-dress.jpg) |

Both are the look's own pieces from `guestPapers.ts`, pinned through the app at 24 cm:
gown `turn 0, gown=print`; coat-dress `turn 2, coat=print`. Roomy cork, one paper doll.

![Close looks](recital-close.jpg)

What I used, in board units, for a recipe later:

- Doll at `(-0.75, -0.1)`, bun, head 6, both forearms at 22.
- Gown worn: its middle 0.03 below her origin. Coat-dress worn: its middle 0.10 above.
- The other garment laid with its middle at `x = 1.35`, at the height it is worn.

What I found:

1. **The bare arm and the gown work with no change to the doll.** The gown's bodice is
   0.33 to each side and her shoulders are 0.38, so the bare shoulder shows on one side
   and the strap's folded top covers the joint on the other. Placed 0.03 low, the strap
   meets her shoulder. Her legs show for about 0.35 below the hem; the gown is not
   floor length at the look's size, and 24 cm is the largest the app offers for it.
2. **The coat's hands depend on the pose.** Its sleeves are short wings that end 0.86
   out and 0.5 up from its middle. With her arms hanging as a new doll's do (8), the
   hands came out at the coat's hip, not from the sleeves. With the forearms at 22 they
   leave the elbow under the wing and come out at its lower edge. So the scene needs
   that pose, and it is the same pose in both photographs.
3. **Either garment can be picked up in every state**, by real pointer drags on the
   board:
   - Coat-dress dragged on over the gown: the gown still shows a hem 0.32 deep (23% of
     its paper). Pulling that hem takes the gown out and leaves the coat on her.
   - Gown dragged back onto her: it slides under the coat. Lifting the coat by its
     collar leaves the gown on her.
   - The doll herself can be picked up by her head or either hand in both outfits, and
     by her bare shoulder in the gown.
   - Walking her carries only what she wears. The garment beside her stays.
4. **The coat always lies over the gown**, because the board stacks by pinning order
   and nothing reorders on a drag. That suits a coat. The scene should pin the gown
   first. Bring forward and Send backward can still change it.
5. **Room decides where she stands.** The coat-dress is 1.76 wide. With the doll in
   the middle of Roomy, the spare coat would not fit beside her without lying over her
   hand, and then she would carry it. At `x = -0.75` both garments fit with 0.26 to
   spare. A torn ticket has the corners to itself.

Both things this needed, a one-doll scene and a ticket, were built next; see the section
above.

## Fifth pass: the market is composition A, with the stall placed by Charlie

Charlie picked A and set the stall: keep the dolls and clutch where they are; the posts
meet the ground a little higher on the page than the sandals, as a stall standing
behind two customers would; the bun has cork beneath the awning; both posts are clear
of the shoes; and when one friend walks away with the clutch, the post her outfit hid
is revealed.

| As it opens | After she walks away with the clutch |
| --- | --- |
| ![Before](market-before.jpg) | ![After](market-after.jpg) |

The recipe now has `stall (-0.85, 0.76)` and `crate (-0.1, -1.46)`. The rebuilt board
differs from the last one only by that scenery: every piece and both dolls are
identical, which I compared field by field.

Measured from the card that is drawn (`marketStall` in `scripts/check-scenes.ts`, so it
stays true):

- The posts meet the ground 0.14 above the sandals' tops.
- There is 0.13 of cork between the bun and the awning at the tightest point across her
  head. The bun sits under the notch between two scallops.
- Neither post comes within 0.05 of any shoe.
- Her outfit hides the right post from its foot to her skirt's waist. She can walk 0.38
  before the board's edge. After that the post stands in the open, foot included,
  except where the clutch in her hand passes in front of it.

**The stall is not centred behind both friends, and that was my call.** In A as first
drawn it was. But she can only walk 0.38 before the edge and her skirt reaches 0.86 to
each side, so a post behind the middle of her would still be hidden after she left.
For "moving her reveals the post" to be true, the right post has to stand behind the
near edge of her skirt, which puts the stall 0.76 further left: its awning covers the
friend in the dress and the space between them, and ends at the other's shoulder.

Two more things follow from the stall being one rigid piece:

- The stall is 3.9 tall, so raising its feet raises its awning by the same amount. The
  bun's breathing room and the posts' height were set together; the checks' limits leave
  about 0.2 of play in its height.
- The counter now crosses behind their hands at the height of the clutch. It reads as
  a counter at waist height. In A it was below the clutch.

And one from the clutch: it is 0.52 wide and she walks 0.38, so the clutch she carries
always ends up in front of the revealed post. The stall is placed so the clutch covers
the post's full width there, with no sliver of post beside the bag.

20. **Centred or revealing.** If the awning over both heads matters more than the
    reveal, `stall (-0.13, 0.76)` centres it. When I tried that, each post showed only
    as a short length between a head and the awning, before and after she walked away.
    A wider board or a narrower skirt would allow both.

## Fourth pass: a visible entry, arrangements, and scenery

Charlie's brief: give *Fish Market Saturday* a visible entry on a fresh pinboard; treat a
board with posed dolls as someone's arrangement even with no garments; and, once a
market composition is picked, try its scenery behind the dolls. "I want to be able to
pick up either friend, carry off the clutch, and photograph the scene with the crate
still sitting exactly where I pinned it."

### The entry

![A fresh pinboard](fresh.jpg)

A fresh board shows the scene on the board itself: title, story and an Open button, in
view without opening anything. Once anything is arranged the card leaves the board and
the same entry is under "Open a scene" in the tools, so there is always exactly one.
This settles decision 10.

### What counts as an arrangement

`isArrangement` in `src/board/model.ts`: a pinned piece, pinned scenery, a paper doll
(posed or not, dressed or not), or an outline guide someone has moved or sized. A chosen
surface alone, or an outline guide nobody touched, is not. An arrangement is never
replaced without the Replace / Keep question.

### Scenery

Cut card pinned behind the dolls: **crate, stall, bunting, fish**
(`src/board/scenery.ts`). Finish & photograph → Scenery adds a piece, and it can be
dragged from wherever no paper or doll covers it, or chosen and moved with the scenery
arrows. Each piece gets a pin in the board's pin style.

- It is stored as `appearance.scenery: { id, kind, x, y }[]`, at most eight, in pinning
  order. It is validated like the rest of the board and absent unless used.
- It lies under the guide and under every paper piece, eight deep included.
- It is always in the photograph, whatever "Keep doll in photograph" says.
- It is not one of the board's pinned pieces, so the rule that decides what a doll
  carries never sees it. Nothing has to be remembered for the crate to stay put.
- Where a doll stands in front of scenery, the pointer picks up the doll.
- A scene's recipe can list scenery; the build pins it and fails if the board would
  have to push a piece in from an edge.

### The compositions to pick from

These were the three candidates. Charlie chose A; see the fifth pass above.

![Three market compositions](compositions.jpg)

- **A, at the stall:** `stall (-0.09, 0.35)`, `crate (-0.1, -1.46)`.
- **B, flags overhead:** `bunting (-0.09, 2.5)`, `crate (-0.1, -1.46)`.
- **C, just the crate:** `crate (-0.1, -1.46)`.

Any of them is three lines in the recipe and a rebuild. They can also be pinned by hand
in the app now, which may be the better way to choose.

### For Astra

15. **The kit's look.** Flat cut card in five colours, no paper prints. The crate is dark
    wood so it reads against cork; on Slate it will be weaker. I only looked at cork.
16. **Scenery needs a chosen surface**, like the guide does, because it lives in the
    board's finish. On the original board the Scenery controls are disabled.
17. **Scenery cannot be resized or turned.** Position only.
18. **The stall is 3.9 tall.** It fits the standard board with 0.14 to spare.
19. **Photograph still needs a pinned piece.** A board of dolls and scenery alone cannot
    be photographed, because that button was already tied to pinned pieces. I left it.

## Decisions for Astra to look at

1. **Her bounds leave the forearms out** (the movement bounds in `makePaperFigures`).
   Otherwise raising an arm near the edge would push her inward and leave her clothes
   behind. The cost: a waving hand can reach into the 0.08 margin or past the board.
   The vertical edges now follow the visible crown and sandals.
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

Third pass: `src/scenes/` (recipe, board, list), `src/board/carry.ts`,
`scripts/build-scene.cjs`, `scripts/check-scenes.ts`, `scripts/check-scene-browser.cjs`.
Fourth pass: `src/board/scenery.ts`, `scripts/check-scenery.ts`.

- `src/board/model.ts`: `FigureLook`, `guideStyle`, `figures`, validation, deep copy.
- `src/board/decor.ts`: `makePaperFigures`; the outline's layout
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
- Third pass: `scripts/check-scenes.ts` (in `npm test`) reads the shipped board without
  a browser: it parses under the saved board's rules, matches its recipe, opens with
  each doll in her own clothes and both holding the clutch, and lets either step away
  with it while the other lets go. `scripts/check-scene-browser.cjs` passes on the dev
  server and a production preview: one click on an empty board; the fish-shirt doll
  steps away with the clutch and a reload keeps it; Keep my board changes nothing;
  Replace is one Undo; no sideways scroll at 390 and 320 px. All five existing pinboard
  browser checks and the paper doll check pass again after the arm change.
- Fourth pass: `scripts/check-scenery.ts` (in `npm test`) covers the arrangement rule,
  each scenery kind's extent, 72 constrained placements on both boards, layering under
  the guide eight deep, the photograph, and nine malformed records.
  `check-scene-browser.cjs` now also checks: the entry is on a fresh board, in view, and
  is the only one; a board of posed dolls with every garment removed is asked about;
  and Charlie's test. With a stall and a crate pinned, each friend in turn is picked up
  by the head and carries off the clutch, the scenery does not move, the saved photograph
  matches the screen byte for byte, a reload keeps it, and scenery can be nudged and
  removed from the controls with Undo. It passes on the dev server and a production
  preview, and so do the five existing pinboard checks and the paper doll check. The
  shipped board is still exactly what its recipe builds.
- Before the Recital: `scripts/check-recital-browser.cjs` passes on the dev server and
  a production preview, and `check-scenes.ts` covers the shipped board. All five
  existing pinboard browser checks, the paper doll check and the Fish Market scene
  check pass again. Both shipped boards are exactly what their recipes build.
- `check-companion-browser.cjs` still could not be run: it needs a frozen baseline build.
- **Not tested:** a real phone, real touch, Safari or Firefox, CI, Node 24. Nothing here
  has been cut from card or folded.

## To try it

1. Finish and pin a shirt and a skirt (the Sardine run guest look is the one pictured).
2. Finish & photograph → Surface: Natural cork → Outfit guide: One figure → Guide style:
   Paper doll.
3. Drag the shirt and skirt onto her.
4. Drag her by the head.
