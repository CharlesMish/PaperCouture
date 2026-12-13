# Moon Garden

The seventh moment in the print collection is a hanbok-inspired paper doll. A
short jacket (jeogori) and a full skirt (chima) each use a separate square. The
trim and large roundels in the first pairing take a cue from a
[jacket and skirt in the Seok Juseon Memorial Museum](https://artsandculture.google.com/asset/chima-and-jeogori-jacket-and-skirt-unkown/AwGMKrLrFQHEqQ?hl=en).
The paper designs, crease patterns and garden are original interpretations.
The doll wears flat folded cards. The jacket has no working armholes.

![Three outfits on the same doll](collection.webp)

## In the garden

Open the garden from the print collection or visit
`studies/moon-garden/index.html?moment=7`. Select Both for an outfit or
Jacket and Skirt to combine prints. A swatch starts the chosen print in
its original orientation. To position the ink, select the piece and use
Refold. My papers accepts personal patterns and photographs.

| Pairing | Jacket | Skirt |
| --- | --- | --- |
| Persimmon moon | Winter silk | Persimmon moon |
| Jade pond | Jade ripple | Two cranes |
| Peach blossom | Peach pearl | Evening orchard |

Try the lantern and moon positions or drag her by the head. Hang the outfit
to see the two folded pieces on the stand. Drop a piece near its brass clips
to rehang it. The selector also reaches the skirt under the jacket. Hanging
uses the top edge of the current folded capture, including after a resize.
Very large garments may extend past the stand. Very small ones may miss
one or both clips. Sizes stay editable. The garden never refits the paper.

The stand and flowers are scenery. In the shallow stage the flowers can
cover paper and take the press. Fireflies are an optional overlay, stationary
with reduced motion. They stay out of photographs and saved arrangements.
The garden uses the shared stage, Refold, Lookbook and personal paper store.
Only this scene writes the arrangement at `paper-couture:moon-garden:1`.

## Try it with paper

The doll wears a jacket from a 21 cm square and a skirt from a 20.5 cm
square. Two equal practice squares will give slightly different proportions.

* **Chima, five folds.** Print up. Mark the top edge five sixteenths of
  the way in from each end. On a true six-inch sheet that is 1⅞ inches.
  Starting on the left, crease from the bottom corner to the mark above
  and fold the top corner in. Fold the long free edge back onto the crease.
  Repeat on the right. Fold the top sixteenth down over the pleats. On a
  six-inch sheet the band is ⅜ inch deep. Do both pleats stay under the band
  after you take your hands away?
* **Jeogori, four folds.** Print up. Turn the bottom twentieth up for
  the lapels. Take the new bottom edge up behind the sheet to meet the top.
  Mark thirds along the top. Mark two band widths in from both ends at the
  bottom. Fold each side in along the diagonal between its marks, left
  first as you look at it. The ends of the sleeves hang below the middle
  of the hem. Do both lapels stay crossed when you release them?

The V comes from the back of the jacket paper. The gold-edged cuffs are
printed on the front. The skirt's band shows the reverse. The unbroken
lower edge carries a printed border.

## Verification

Run `npm run check:moon-garden` for folded dimensions, layer counts, face
orientation, crease vertices and motion checks sampled at 161 poses per fold.
Up to three layers bend on one crease. The largest local stacks in the
finished pieces are six layers in the skirt and eight in the jacket. These
tests use thin facets and cannot establish real paper thickness, springback
or continuous collision clearance. Both designs await a physical trial.

With the production preview running, run
`node scripts/check-moon-garden-browser.cjs` with Playwright available.
The check also accepts BASE_URL, CHROMIUM, PLAYWRIGHT_MODULE and MOON_OUT.
It exercises the collection entrance, print mixing and personal print import,
both Refold routes, walks, picking, clips, nudges, Undo, reload, Lookbook,
photographs and narrow layouts.
