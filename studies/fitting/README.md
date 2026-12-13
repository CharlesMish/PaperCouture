# Fitting room

Compare a top on its own and under outerwear. Both figures wear the same folded clothes, paper print, skirt and pose. The left picture shows where the arms emerge. The right shows which edges the outer piece covers.

## Things to try

- Choose **One arm up**, **Oat wrap** and **Swing coat**. At 21 cm, the short sleeves of the blouse end above the elbows, the hem overlaps the skirt by 1 cm of paper and the coat covers the blouse edges. Turn on the red marks and compare **Camp shirt**. Its cuff faces down. The raised forearm passes behind the sleeve.
- Keep the Oat wrap and try a 19 cm blouse. **Waist** shows the gap between the hem and waistband. At 24 cm, check **Arms** for the sleeve reaching the raised forearm. **Original** restores the chosen design’s starting square.
- Choose **Arms down**, **Blossom wrap** and **Plum capelet**. Compare the silhouette of the blouse with the 18 cm Cross-wrap. The blouse sleeves extend past the capelet. A hairline of the Cross-wrap can still show.
- Try **My papers**. The scene preview shows both ways of wearing the print. **Piece** helps place a single motif before a coat or waistband covers it. Apply adds the paper to this fitting. **Fold this top** goes to the workshop with the design, paper and square.
- **Save picture** records the current zoom, any red marks and three measurements on a PNG. Undo and Reset fitting only affect this room.

## Measurement

The room uses the shared PaperDoll renderer, the workshop's scene captures, the Rain tops and bottoms studies, and the Rain sleeve study’s ownership pass. Resizing keeps the highest point of the captured sheet at the same height. One board unit equals 10 cm of paper. Each view has a calibrated rule. At the waist, the dashed lines follow the low edge of the top and high edge of the skirt. Their vertical difference is the overlap.

In the first view the red mask marks visible top paper over the bare card's forearm pixels. Elbow discs are separate. On the right it marks top paper outside the leftmost and rightmost outerwear pixels on rows above the waistband where the outerwear spans both sides. The neckline stays open. Each side needs at least six solid pixels in the 640 × 800 ownership pass to count in the notes. Side names are relative to the viewer. A visible edge can be intentional.

The figures are flat projections. These checks cannot certify physical foldability or fabric clearance. The room writes only its own outfit to `paper-couture:fitting-room:1`. My papers uses the shared local print collection. Stage and board saves stay separate.

## Browser check

With a production build served locally and Playwright available, run

```sh
BASE_URL=http://127.0.0.1:4173/ node studies/fitting/check.cjs
```

Set `PLAYWRIGHT_MODULE`, `CHROMIUM` and `OUT_DIR` if needed. The check covers the size limits above, garment and pose changes, paper, the saved picture, Undo, reload and narrow layouts.
