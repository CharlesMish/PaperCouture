# Short-sleeved blouse

One uncut square folded as a short-sleeved top sized to a paper doll's arms. It
was selected from the rain tops comparison
([`studies/rain-tops`](../../studies/rain-tops/README.md)) and is now a design
of its own, `blouse`, with a ten-step folding sequence
([`src/fold/blouse.ts`](../../src/fold/blouse.ts)).

Choose **Fold a piece → Browse pieces → Short-sleeved blouse**. The Rain
blouse study, Refold and `index.html?design=blouse` use this same construction.

## Construction

It is the camp-collar shirt's sequence with other proportions. Nothing is added
to resemble the camp shirt: there is no collar, no contrast cuff and no sloped
shoulder in this pass.

![Crease pattern of the blouse](../crease-patterns/blouse.svg)

| Step | Fold | On a 21 cm square |
|---|---|---|
| 1–2 | Fold a wide strip of each side edge **behind** the print | 2.9 cm each; the sheet is now 15.1 cm wide |
| 3 | Turn over | |
| 4–5 | Gate folds toward the centre | creases 4.2 cm from the centre line; a 1.7 cm gap between the panels |
| 6–7 | Open each panel's lower corner outward as a sleeve | crease from the foot of the gate fold to a point 2.8 cm in and 4.5 cm up |
| 8–9 | Turn out each panel's upper inner corner | crease from the top of the gate fold to the inner edge, 1.7 cm down |
| 10 | Raise the body | crease 9.9 cm up from the bottom edge; the edge lands 1.3 cm below the top |

The finished piece is 11.3 cm wide and 11.1 cm tall. Each sleeve stands 1.5 cm
out from the body and hangs 26° out from vertical, from 1.3 cm to 4.3 cm below
the top.

- **Sleeves.** Each is a corner of a gate panel, so both are plain to see when
  the piece lies alone. The folded-back strip sets the sleeve's length and
  stays inside it.
- **Neckline.** A plain band of the paper's reverse, 1.3 cm deep. It is the
  continuous backing sheet; there is no neck opening.
- **Shoulders.** Square. Sloping them through the wide strips folds more
  layers than the hinge check allows (0.0495 against 0.044).
- **Recipe.** `{ "design": "blouse" }`, with no fold choices in this pass.
  A paper change, a new size and Refold all rebuild this sequence.

## Fit on the rain doll

Folded from 21 cm, with its upper edge at the camp shirt's height on her:

- **Arms.** Each sleeve covers about two-thirds of the upper arm. Both arms
  leave through the sleeves' lower edges, above the elbow. Both elbows and both
  forearms are clear of the blouse, the raised one included.
- **Sizes.** It fits her from 20 to 23 cm, resized with the neckline held.
  - At 19 cm the hem no longer reaches the skirt.
  - At 24 cm the sleeves reach her elbows and one begins to cover the raised
    forearm.
  - There is no automatic fitting; the size control is the player's.
- **Waist.** See the [Rain blouse study](../../studies/rain-blouse/README.md).

## Simulated checks

`npm run check:blouse` (part of `npm test`) runs
[`scripts/check-blouse.ts`](../../scripts/check-blouse.ts). Its numbers are in
[`evidence/geometry.json`](evidence/geometry.json).

- Every fold state passes the engine's state check.
- Each of the ten operations is sampled at 161 frames: no piercing, edges
  rigid to 4e-16, hinge gap 0.0385 against a limit of 0.044, and the strips
  folded behind stay above the table.
- Moving a sleeve hinge off the foot of its gate fold is refused as a tear.
- From the front only print shows below the neckline band: no strip and no
  cuff. Paper outside the body is that side's sleeve corner, and the two
  sleeves match.
- The design folds the same paper as the study's parametric construction.
- The camp-collar shirt's construction is unchanged.

These are thin rigid facets in a simulation. They do not show that paper folds
this way, holds its shape, or survives the thick fold.

## Paper trial

A first hand fold made a recognizable flat blouse with two working sleeve
folds. The awkward part was matching the neckline. The intended view is face
up on a paper doll. The backing continues across the neck. The construction
has no locking tab and we have not measured how well different papers stay flat.

### Folding by eye on an 8½-inch square

Save a strip from the offcut. Mark 13, 17, 30 and 55 mm along one edge from
the same end. These rounded dimensions are specific to an 8½-inch square.

1. Turn about 30 mm behind on each side. Match the widths before pressing.
2. Turn the sheet over. Fold both sides inward loosely and adjust the gap
   to about 17 mm, straight from top to bottom.
3. Measure 55 mm up **along each inner edge** from the bottom. Fold from
   each outer bottom corner to the mark. Keep the strip inside the sleeve.
4. Use the gap itself as a gauge. Mark that distance down each inner edge
   from the top. Fold the upper corners outward and match the two slopes.
5. Bring the bottom edge up to land 13 mm below the top. Match the two
   ends before pressing from the centre out.

### Further trials

The questions below are for comparing stocks on the original 21 cm square.

**1. The folded-back strips (steps 1–2, tested at steps 6–7).**

- After the gate folds, each strip lies inside its panel. The sleeve crease
  runs through the panel and the strip together for most of its length.
- Open each sleeve corner. Does the strip stay flat inside the sleeve, or does
  it slip, buckle or spring open at the sleeve's lower edge?
- From the front, does any reverse colour show at the sleeve ends? The
  simulation shows none.
- If the strip creeps, note by how much at the sleeve's lower edge. A sharper
  first crease or a narrower strip are the things to try next.

**2. The thick body fold (step 10).**

- The crease passes through three layers for most of its width: the backing,
  a panel and its strip. Only the 1.7 cm gap at the centre is a single layer.
- The raised stack is up to eight layers thick near the sleeves, the same
  count as the camp shirt's thickest place.
- Does the crease form cleanly in one fold, or does it need working from the
  centre outward? Does the print crack along it?
- Nothing locks the body. Does it lie flat on its own, under a book overnight,
  or only with a dab of glue? Where does it spring: at the centre gap or at
  the sleeves?

**Record:** the paper and its weight, the finished width and height (11.3 by
11.1 cm expected), each sleeve's angle and how far it stands out (26° and
1.5 cm expected), and a photograph laid flat and held against the doll
drawing. One note per question above is enough.
