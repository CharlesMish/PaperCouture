# A Little Rain: two tops designed for the doll (wardrobe comparison)

This study compares two tops for the rain doorway against the shipped camp
shirt. It follows the raised-sleeve study
([`../rain-sleeve/README.md`](../rain-sleeve/README.md)), which stays as
evidence. Nothing shared changes:

- the camp shirt, its recipe and the rain scene are untouched;
- no saves are touched, and no study page is added to the build.

**Base:** `study/rain-raised-sleeve` at `2193723`.

**What stays fixed:** the doll's proportions and pose (right forearm 140°, left
12°), the skirt, boots, umbrella and its grip, the Slate grain paper and the
scenery.

**Pose:** neither top needed a pose adjustment, so the pose shown is the
unchanged one throughout.

| | Top | Construction | Square | On the doll |
|---|---|---|---|---|
| A | Lapel vest, short | Existing fold, unchanged | 17 cm | Collared, sleeveless |
| B | Short-sleeved blouse | New study construction, below | 21 cm | Short sleeves along the upper arms |

Both are captured from the fold engine with the workshop's sheet renderer.
Each is placed in the shirt's slot, with its top edge at the camp shirt's
height on the doll (vest 1.02, blouse 1.00 board units).

## The blouse construction

![Crease lines and the engine's fold states for the blouse](../../docs/doll-workshop/rain-tops-blouse-construction.jpg)

The camp shirt's sleeves are corners of its gate panels, opened outward and then
raised with the body. Three of its proportions keep that sleeve off a doll's arm:

- the body is wide;
- the sleeves begin low, at the top of the raised front;
- each sleeve is as long as the panel is wide, so its cuff ends below her
  elbow.

The blouse keeps the same sequence and changes those proportions only:

1. **Wide edges, folded behind.** Each strip is 28% of the half-width, about
   2.9 cm. The sleeve's length is the distance from the gate fold to the folded
   edge, so this shortens the sleeves and keeps the strips out of sight.
2. **Gate folds at ±0.4,** for a narrower body.
3. **Sleeve corners opened.** The hinge pivots at the foot of each gate fold, as
   on the camp shirt, but is steeper. Each sleeve hangs 26° out from vertical,
   along her upper arm (29°).
4. **Collar points turned out,** as on the camp shirt.
5. **Body raised from y −0.06** instead of −0.21. The raised front now reaches
   almost to the top, so the sleeves start at her shoulders.

The shoulder slopes are left out (square shoulders). Through the wider strips
they would fold 9 layers: hinge gap 0.0495 against the check's 0.044.

`blouse.ts` is one parametric builder. With the camp proportions it reproduces
the shipped camp shirt exactly, which `check.ts` confirms. It has 10 steps.

## Comparison

![The camp shirt, vest and blouse laid aside and worn at the opening and doorway, umbrella closed and open, at scene size and close up](../../docs/doll-workshop/rain-tops-comparison.jpg)

![Raised arm, hanging arm, neckline, waist and the doll with the top removed](../../docs/doll-workshop/rain-tops-details.jpg)

Measured on the engine's facets, placed as on the page (board units; 0.1 is
1 cm on a 20 cm reference square):

| | Camp shirt | Vest | Blouse |
|---|---|---|---|
| Upper arm | covered to the elbow | bare from the armhole | covered for 0.35 of 0.537, then bare |
| Where the arm comes out | through the sleeve's top edge (raised); behind the cuff (hanging) | the armhole | the sleeve hem: the whole arm width is sleeve just above it |
| Elbow showing | 0 | 100% | 100% |
| Raised forearm behind the top | 0.012 units², through the sleeve | none, 6 mm clear | none, 7 mm clear |
| Hanging forearm behind the top | 0.034 units² | none, 5 mm clear | none, 9 mm clear |
| Doll's torso uncovered (waist to shoulders) | 0 | 0 | 0 |
| Neckline | pointed collar, top at 1.05 | V with lapels to 1.02 | short straight edge at 1.00, oat collar band, a little neck showing |
| Hem below the skirt's top edge | 0.24 | 0.16 | 0.10 |
| Hem half-width | 0.54 | 0.47 | 0.42 |

**Waist.** The wrap skirt's waistband reaches 0.56 on her right. Under the vest
and the blouse its corner shows beside the hem, as it does with no top. The
camp shirt nearly covers it.

**Laid aside.** The blouse reads as a short-sleeved T shape, with both sleeves
plain to see. The vest reads as a vest.

**Grip.** The umbrella grip sits on her hand, read from the rendered forearm
card, to 0 px for all three tops at the opening and doorway, open and closed.

## Recommendation

**Take the blouse forward.** *(Chosen. It is now the design `blouse`, playable in the [Rain blouse study](../rain-blouse/README.md).)* It is the one that answers the brief. Both
sleeves are real panel corners, the arms leave through their hems above the
elbow, and the raised forearm and the umbrella are clear. Recipe options and
editor changes wait until it is chosen.

The vest is the fallback. It is an existing fold that fits now with no new
construction, but it avoids sleeves rather than solving them.

Open points for the blouse:

- **Shoulders.** They are square. The slopes fail the layer check, so sloped
  shoulders would need another order or narrower strips.
- **Neckline.** It is a straight band. There is no distinct collar like the
  camp shirt's.
- **Waist.** The hem is narrower than the skirt's waistband corner.
- **Colour.** Like its body, its sleeves show print. Hidden strips leave no
  contrast cuff, and visible strips this wide would colour the whole sleeve
  oat.

## Simulated checks and physical paper

**Simulated fold checks** (`node --import tsx studies/rain-tops/check.ts`):
every state passes `checkState`, and each operation is sampled at 160 frames.

| | Steps | Piercings | Hinge gap (limit 0.044) | Edge drift | Table | Smallest facet |
|---|---|---|---|---|---|---|
| Blouse | 10 | 0 | 0.0385 (same as the camp shirt) | 4e-16 | clear | 0.025 of 4 |
| Lapel vest | 8 | 0 | 0.0165 | 4e-16 | clear | 0.024 of 4 |

**Physical-paper feasibility** has not been tried: no square was folded. These
are the things to try first:

- whether 2.9 cm strips folded behind stay put once the sleeve corners are
  opened through them;
- whether a 21 cm square of Slate grain takes the body fold. Its crease
  passes through three layers for most of its width, and the raised stack is
  up to eight layers thick near the sleeves, the same count as the camp
  shirt's thickest place. (An earlier version of this note said "seven
  layers"; that was the engine's hinge-gap measure, not a count of paper.)
- that, like the camp shirt, nothing locks the raised body.

The vest's physical notes are its own, in the collection reference.

## Tools

These are development aids, not built or linked:

- **`blouse.ts`:** the parametric blouse.
- **`check.ts`:** the simulated checks above.
- **`tops.html?top=camp|vest|blouse`:** Astra's rain stage, unchanged, with the
  shirt slot swapped. The page opens fresh each time, under its own save key.
  The vest keeps its real recipe, so Refold is available on it (not exercised
  here). On the blouse Refold is inert, since the blouse has no recipe yet.

The renders are browser emulation in desktop Chromium on the dev server. They
are not a device trial.
