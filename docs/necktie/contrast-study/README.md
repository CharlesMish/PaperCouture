# Two paper necklines

![The studio's current tie and diagonal contrast fold in Oat linen and Pinstripe lining](fronts.jpg)

The current tie turns its narrow point down and tucks it back up. On Oat linen, the returning point draws a small V at the neck. Both the knot and the blade show the printed face.

The seven-move study folds the corner forward on a slant while the square is still open. The usual four kite folds then narrow the sides from behind. The reverse face shows at the neck. Oat linen gives a plum top, and Pinstripe lining gives a figured top above the striped blade. Both ties lie flat. The neck treatment on each is a paper fold.

The comparison uses front views from the studio with the same paper orientations. Only the construction returned for the tie was switched in the comparison build. The alternate construction lives in [fold.ts](fold.ts).

Run `node --import tsx docs/necktie/contrast-study/check.ts` from the repository root to check the two folds. Each retained square passed the engine's state checks. Sampling 81 poses per operation gave a maximum hinge gap of 0.0385 against the 0.044 limit for both designs, with zero strict triangle piercings. A physical fold is still to try.
