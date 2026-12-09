# A Little Rain: raised forearm and sleeve (diagnosis only)

A bounded fit study of the editable rain doorway, where the raised forearm
appears to come through the camp-collar shirt's upper sloping edge, above its
folded cuff. This branch is diagnosis and evidence only. It changes no study,
scene, save, shared stage, figure or fold code, and adds no page to the build.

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
the measured geometry, not a rendered candidate.

## Tools and checks

- `identify.ts` and `diagnose.html` are development aids, not built or linked.
  `diagnose.html` renders the outfit and its map for any worn set, forearm
  angle, umbrella state and shirt size.
- The evidence was rendered against a production build in desktop Chromium.
  Nothing was tried on a real device or in physical paper.
- No code paths changed, so no study or scene checks are affected.
