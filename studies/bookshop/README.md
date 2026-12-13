# Rain at the Bookshop

Open `studies/bookshop/` through the dev server or the built site. Drag her head to walk or choose **Visit the bookshop**. The cat waits in the lit window. Try a different paper on her skirt, switch to the pleated skirt and back, then take a photograph at dusk.

## How the stage works

- The shared stage controller handles dressing, selecting, Undo, resizing, Refold, personal papers, photography and the lookbook. The rain wardrobe supplies the raised arm, grip, boots, blouse and both skirts. The opening puts the centred wrap skirt over the blouse hem.
- The spare skirt appears in the outfit button. Its paper and folds travel with it when the skirts trade places. Use **Choose a piece** to edit the spare, then an arrow to bring it onto the street.
- Both lighting settings use the same shop, cat, rooftops, hydrangeas and paving. The set is drawn once per light. The foreground's alpha mask also controls picking when the doll passes behind the flowers. Boot soles determine her contact with the ground.
- The optional shower and ripples run on a separate transparent layer. Pausing, hiding the tab, scrolling away or opting into reduced motion stops the loop. Photographs always capture the still illustration.
- The arrangement uses `paper-couture:bookshop:1`. Lighting is stored separately under the same key with `:light` appended. An album entry captures both.

## Browser check

With Playwright and Chromium available, serve the built site and run

```sh
BASE_URL=http://127.0.0.1:4173/ node studies/bookshop/check.cjs
```

The check exercises the real controls, including dragging the loose blouse behind the planter, returning to the flat view, and checking the umbrella grip and boot contact in both views. It verifies the downloaded still during animation, the reduced-motion preference, both skirts, Undo, reload and narrow layouts. Set `OUT_DIR` for the pictures, `PLAYWRIGHT_MODULE` for a separate Playwright install and `CHROMIUM` for a particular browser executable.
