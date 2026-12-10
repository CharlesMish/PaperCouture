# A Little Rain: raised forearm and sleeve (diagnosis only)

A bounded fit study of the editable rain doorway, where the raised forearm
appears to come through the camp-collar shirt's upper sloping edge, above its
folded cuff. The diagnosis below was followed by one bounded construction
study ([Raised-sleeve construction](#raised-sleeve-construction-study)). Neither
changes a study, scene, save, shared stage, figure or fold code, and neither
adds a page to the build.

- **Base:** draft PR #78 at `0365b8d`, which carries the shoulder, Plum,
  recital, rain and gate work.
- **Ownership:** `studies/rain/` is Astra's and is not edited here. There was
  no `astra/rain-sleeve-study` on the remote to integrate.

## What is where

![Shirt on and off with the doll card split into body, upper arm, elbow and forearm](../../docs/doll-workshop/rain-sleeve-diagnostic.jpg)

This study's `identify.ts` recolours the stage's own render by owner. Unlike
the Plum map, it splits the doll's cut card into its pieces. In the opening
(21.6 cm shirt, viewer-right forearm at 140°, umbrella tilted −6°):

- **Upper arm.** It is fixed, 0.537 units from the shoulder (0.32, 0.84) to
  the elbow (0.58, 0.37), and is completely covered by the sleeve.
- **Elbow and forearm.** The elbow disc is hidden under the sleeve. The forearm
  turns there, behind the shirt, and first shows at (0.65, 0.43) on the
  sleeve's upper edge, 0.09 from the elbow.
- **Cuff.** The cuff is the shirt's own paper reverse, the prepared edge strip
  folded at `shirt-edge`. It runs along the sleeve's lower edge, from
  (0.78, 0.22) inwards, and lies wholly below the elbow, with its top at
  y 0.285.

## Diagnosis

The constraint is the **card construction against this sleeve**. It is not
the forearm pose, and it is not layer order.

- **The sleeve's opening faces down and out.** The camp shirt's sleeve is a
  triangular flap, made for a hanging arm. The left forearm, at 12°, comes out
  of its cuff correctly.
- **No raised-arm pose reaches the cuff.** A raised forearm, with its hand
  above the elbow, can only leave the sleeve through the cuff if the elbow is
  at or below the cuff. With the upper arm fixed at 0.537, that never happens:
  - the lowest possible elbow is at y 0.303, above the cuff's top;
  - the best elbow position for reaching the cuff is only 0.016 from where it
    already is, and still 0.149 short (7.7 cm at her 1.75 m scale).

  So the hypothesis "a cut-card pose whose elbow meets the sleeve end" cannot
  be met without lengthening the upper arm by about 28%. That would make it
  longer than a human proportion, and longer than her other arm.
- **Not the forearm angle.** Any raised angle only moves where the forearm
  crosses the upper edge. Astra's 95–140° renders show the same.
- **Not layer order.** The forearm already sits behind the shirt. Putting it in
  front would draw the arm over the sleeve.

## Nearby shirt sizes

The sizes were resized with the stage's own control, upper edge held, and
measured from the ownership map:

| Shirt | Cuff to elbow | Forearm first shows | Card showing above the shoulders | Upper arm showing |
|---|---|---|---|---|
| 20 cm | 0.074 | 0.074 from the elbow, still above the cuff | 190 px | 107 px |
| 21.6 cm (shipped) | 0.150 | 0.089 | 29 px | 0 |
| 23 cm | 0.217 | 0.103 | 0 | 0 |

Smaller shirts bring the cuff nearer, but only below about 19 cm could its top
rise above the elbow. By 20 cm, card already shows above the shoulders and
along the upper arm; Astra's 18 cm trial added a waist gap. Larger shirts move
the cuff further away. These are fit limits of the doll, not a fix.

![The baseline at the opening and the doorway, umbrella closed and open, the shirt laid aside, and at 20 and 23 cm](../../docs/doll-workshop/rain-sleeve-baseline.jpg)

## Recommendation

Stop here. Neither a pose nor a resize gives a convincing improvement, so
nothing is shipped: no raised-arm pose, no trim and no resized default. The
rain opening, its saves and the raised-arm open/close interaction are as
they were.

A real fix needs a sleeve whose opening faces the raised forearm. That is a
raised-arm construction, to be proposed and studied on its own:

- **A sleeve folded upward.** A camp-shirt variant whose sleeve crease
  (`shirt-sleeve-right`) is rotated so the flap points outward. This is a fold
  change: build it with the engine, record it in the fold recipe, and keep
  older shirts on the classic sleeve.
- **A matching upper-arm pose.** The upper arm would turn about the shoulder to
  lie inside that sleeve, with the elbow at its opening. This is a figure
  change: a persisted, per-figure upper-arm angle, and the other dolls
  unchanged.

By this geometry, the opening only starts to face a 140° forearm once the
sleeve and upper arm are raised by roughly 30°. Clear exit needs nearer 60°.
That holds the arm out from her side, moves the umbrella grip about 0.3 units
outward, and would need the doorway room re-checked. This is an estimate from
the measured geometry, not a rendered candidate. *The construction study below
found that re-angling this crease cannot do it; see there.*

## Raised-sleeve construction study

Can a genuine fold of the camp shirt's own paper put the sleeve opening around
the raised forearm, keeping the upper arm where it is and changing it only if
necessary? Same base, arm lengths and 21.6 cm shirt as above. Every variant
was built by the fold engine (`buildCampShirt()` plus or minus one fold) and
validated with `checkState` and a 160-frame motion check (piercing, hinge gap,
edge length, table). Nothing is stretched, trimmed, hidden or added.

![Shipped shirt, the added fold, the candidate shirt alone, and worn](../../docs/doll-workshop/rain-raised-sleeve-construction.jpg)

**What the paper allows.** The right sleeve is the panel's free corner folded
out at `shirt-sleeve-right`. It stays hinged to the panel along an edge under
the body, from the armpit (0.54, 0.60) to (0.09, −0.22); its cuff is the paper
edge strip along its lower side, at right angles to the upper edge at the tip.

- **Re-angling the sleeve crease does not help.** The crease must start at the
  panel's corner; any other start tears. Moving its other end over 49
  positions rotates or resizes the flap, but the cuff stays on the lower side.
  With 8 of those flaps and the upper arm turned anywhere from −61° to +27°,
  a 140° forearm never leaves through the cuff. The estimate above, that
  raising the sleeve 30–60° would turn its opening, does not hold for this
  construction.
- **Shortening the sleeve is blocked.** A crease across the sleeve that reaches
  its hinge tears. A crease from the cuff edge to the upper edge can only turn
  the tip forward while the moving part stays outside the body (beyond x 0.54);
  further in it is trapped under the body. Tucking the tip behind instead is
  valid, but it hides the cuff and leaves a plain print edge.
- **What a turn can do.** Turning the tip forward along such a crease shows the
  paper's reverse along the sleeve's outer edge, where the forearm leaves. It is
  one valley fold of the right sleeve only, made last
  (`RAISED_SLEEVE_TURN` in `construction.ts`).

**Keeping the pose is not enough; turning the upper arm 7° in is.** The band
can only be as wide as the sleeve beyond the upper arm's outer edge, about
2.4 mm here:

| Variant | Reverse band where the forearm leaves | Elbow showing | Sleeve beyond the forearm |
|---|---|---|---|
| Shipped shirt and pose | none, print edge | 0 | 0.037 units² |
| Turned sleeve, pose kept: widest with the elbow covered | 1–2 mm | 0–2% | 0.030 |
| Same turn, pose kept | 3 mm | 29% | 0.019 |
| Shipped shirt, upper arm 7° in | none, print edge | 0 | 0.037 |
| **Candidate: same turn, upper arm 7° in** | **8.2 mm** (the cuff strip is 8.6 mm) | **0** (1.6 mm margin) | **0.019** |

The pose change is the same card turned about the shoulder (no stretch), with
the forearm still at 140°. The elbow moves from (0.58, 0.37) to (0.52, 0.34),
and the umbrella moves with the hand.

![Shipped, turn only, pose only and candidate at the opening and doorway, umbrella closed and open, at scene size and close up](../../docs/doll-workshop/rain-raised-sleeve-comparison.jpg)

Checked on the candidate:

- **Construction.** It passes every state check and the 160-frame motion check:
  0 piercings, hinge gap 0.0385 (the shipped shirt's own maximum; limit 0.044),
  edge drift 1e-15. The other 22 facets are identical in shape and stacking
  order, and the paper area is unchanged.
- **Grip.** The umbrella grip sits on the hand, read from the rendered forearm
  card, to 0 px at the opening and doorway, open and closed. It moves 7 px
  left and 3.5 px down on the canvas.
- **Rest of the outfit.** Close-ups differ from the shipped shirt only right of
  the body edge: the right sleeve, arm and umbrella. The left shoulder,
  neckline and waist are pixel-identical.
- **Capture route.** The capture reproduces the saved shirt exactly (3,762
  values, maximum difference 0), and the page's shipped variant is
  pixel-identical to the rain stage.
- **Sizes.** At 20 and 23 cm it shows the same fit limits as the shipped shirt.

**Verdict: not convincing; stopping here.** The construction does what was
asked: the forearm leaves through a reverse-lined opening, the elbow and upper
arm stay covered and less sleeve hangs below the arm. But the band takes its
width from the same centimetre of sleeve that showed outside the body. The
visible right sleeve becomes a narrow oat wedge, and at scene size, and laid
beside her, the shirt reads as one-sleeved.

So no pose control, recipe, scene or save changes are proposed. The paths left
are a separate wardrobe comparison with an existing top, or a new shirt
construction whose sleeve is designed for a raised arm; that is beyond this
flap.

## Tools and checks

- `identify.ts` and `diagnose.html` are development aids, not built or linked.
  `diagnose.html` renders the outfit and its map for any worn set, forearm
  angle, umbrella state and shirt size.
- The evidence was rendered against a production build in desktop Chromium.
  Nothing was tried on a real device or in physical paper.
- No code paths changed, so no study or scene checks are affected.
- `construction.ts`, `candidate.html` and `candidate.ts` are development aids
  for the construction study, also not built or linked.
  - `candidate.html?fold=1&arm=-7` runs Astra's rain stage, unchanged, with
    the candidate.
  - `fold=1` captures the turned shirt from the engine with the workshop's
    sheet renderer.
  - `arm=-7` turns the right upper-arm card about the shoulder, on that page's
    own render only, and carries the umbrella with the hand.
  - The page keeps its own save key.
- The construction study's renders came from the dev server in desktop
  Chromium. They are browser emulation, not a device or physical-paper trial.
