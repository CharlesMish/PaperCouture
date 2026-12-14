# The print collection

![Six photographs of the five interactive scenes](collection.webp)

The two bookshop photographs show the same skirt. In the first she wears a
repeat of dark leaves and camellias. By lamplight a single small bowl of
flowers sits on the front of the wrap. The zigzag under the picture is the
reverse of the same sheet in both photographs.

## ArtX • Six moments

Choose a card at the entrance. **Print collection** takes you back. Each card
uses the same editor and keeps changes locally. The pinboards remain below.

1. **Rain at the Bookshop.** Try a new print on the wrap or the blouse.
2. **The First Plum Blossom.** Lift the capelet from the pavilion rail.
3. **Before the Recital.** Walk across the window light in Shallow stage.
   The light follows the figure's silhouette and leaves the paper colours
   in the folding room alone.
4. **A Little Rain.** Her other hand carries the umbrella. Try the wrap
   from the rail. The pleated skirt takes its place.
5. **First Tracks.** Find the other mitten and compare the pair at blue hour.
6. **Back for the Cat.** Start on the shop step by lamplight.

In 02 and 04 drag the paper near the clip to put it back, or select the loose
piece and use **Return to the rail**. The attachment follows the top edge
when the piece changes size. You can move it away and keep it there.

The entrance links include `moment=1` through `moment=6`. Moments 02, 04
and 06 use independent save keys ending in `plum-rail:1`, `lantern:1` and
`evening:1`. The other cards reuse their established saves. Open the older
pavilion and Rain arrangements from Paper studies.

## Try your own picture

1. Open **Rain at the Bookshop**. Tap her skirt, or use **Choose a piece** to
   select it even if the planter covers it. Open **My papers** below the scene.
2. Try the fourth swatch, **Little arrangement**. Use **Fit motif** for a first
   placement. **Piece** lets you drag the print on the garment itself. Dragging
   the square moves the same ink in the unfolded sheet's coordinates. The
   shaded areas disappear inside the folds. **Scene** shows what another
   garment might cover.
3. Use **Bring your own print** to choose a picture or drop it into the dialog.
   A Pattern Lab tile starts as a repeat with its original aspect ratio. A
   photo starts as a single motif. Switch modes, rotate, change scale, then
   set a ground and reverse. Try a transparent export of a vessel on a
   coloured ground.
4. Name the paper and **Apply paper**. Applying it saves a copy locally. Go
   to another scene to try the saved paper on a different piece. **Save paper**
   also works without changing the outfit. Cancel leaves a garment alone.
5. To make a portable copy, **Export paper**. Use **Bring your own print** to
   reopen the resulting `.paper.json` elsewhere.

![An imported Pattern Lab Kagome repeat on the folded wrap skirt](pattern-lab.webp)

**My papers** is also on the home page, folding table, Refold, the fitting
room and the pinboard for eligible pieces. From home, applying a paper
takes it to the folding table. Editing a matched pair changes both prints
and keeps the two pieces' separate angles. The umbrella handle keeps its
own paper.

## Try a fitting

![The same blouse alone and under the capelet in the fitting room](fitting.webp)

In the [fitting room](../../studies/fitting/README.md) choose **One arm up**,
**Oat wrap** and **Swing coat**. Compare the camp shirt with the 21 cm blouse
and use the **Arms** and **Waist** crops. Try the blouse at 19 and 24 cm. The
waist opens at the smaller size. The raised forearm reaches the sleeve at
the larger size. Try the same blouse under the Plum capelet to see where the
sleeves extend beyond the capelet.

The two poses in each comparison are identical. Measurements use the actual
folded garments and the projected silhouettes. They describe this view of
the digital doll. Players can keep a deliberate overlap or make a different
choice. **Fold this top** opens the workshop with the chosen top, paper and
square. A fitting has its own save.

## Make a pair of photographs

In [Rain at the Bookshop](../../studies/bookshop/README.md) try **Lamplight**,
walk to the step and close her umbrella. Open **Lookbook** and name the
picture. Save a second look in another scene. Use **Compare** and **Download
spread**. Choose **Review in scene** to open a saved look in its own room,
then **Restore look** to bring back the outfit and light. Undo takes you back
to your previous arrangement.

![Two named looks in a spread](lookbook.webp)

The four earlier dioramas have [illustrated lighting](../../studies/atmosphere/README.md).
The cards open those settings. **Original** returns to the quieter backdrop.
Existing direct links without a lighting parameter keep the original opening.
Movement is optional. Rain at the Bookshop starts with light rain when the
device allows motion. Its photograph keeps the painted rain and omits moving
drops. In the other rooms the still catches the current petals, dust, rain or
snow. The [lookbook](../../studies/lookbook/README.md) saves a still and an
editable arrangement together.

## Where things live

- The original scenes keep their keys. The bookshop and fitting room use their
  own saves. The local print collection and lookbook use IndexedDB. Clearing
  site data clears these. The browser, device and address matter. A PNG
  export contains a picture alone. The editable look refers to its local
  papers. Export personal papers separately to use them on another device.
- Supported inputs are PNG, JPEG, WebP, Pattern Lab v1 `.tile.json` with an
  embedded picture and the workshop's `.paper.json`. A tile's edit link is
  ignored. Embedded SVG tiles are rasterized in an image element. No remote
  image fetch or login is needed.
- Files can be up to 24 MiB and 50 million pixels. Stored images are bounded to
  2048 px on the longest side. The collection allows 64 source images and
  64 million retained pixels in total, subject to browser quota. Recipes
  share the original picture. Only unused images can be discarded. A damaged
  source can be repaired by reimporting its exported paper.
- The art is painted in the local scenery and paper modules. The gate and
  waiting room keep their original Diorama Lab assets. See the [waiting-room
  registration](../../studies/recital/open-waiting/PROVENANCE.md). A useful
  future exchange with the lab is a pair of transparent foreground and
  background layers with common coordinates, ground and scale. Clothing,
  gestures, saved outfits and foreground picking belong here. A lab export
  can remain usable on its own.
- The Cormorant Garamond and DM Sans font licences ship in the build's
  `fonts/` directory.

## Reproducing the checks

Use Node 24, `npm ci`, `npm run typecheck`, `npm test` and `npm run build`.
Serve `dist` with `npm run preview`. With Playwright and Chromium available,
run these checks in fresh browser profiles. Set `PLAYWRIGHT_MODULE`,
`CHROMIUM` and `CHROMIUM_EXECUTABLE_PATH` for external installations.

```sh
export BASE_URL=http://127.0.0.1:4173
node scripts/check-six-moments.cjs
node scripts/check-atelier-browser.cjs
node studies/bookshop/check.cjs
node studies/fitting/check.cjs
node studies/lookbook/check.cjs
node studies/atmosphere/check-light.cjs
node scripts/check-editable-scenes-browser.cjs
node scripts/check-scene-entry-browser.cjs
node scripts/check-refold-browser.cjs
node scripts/check-garment-refold-browser.cjs
node scripts/check-studies-browser.cjs
python3 scripts/check-workshop-launcher.py
```

The store check imports TypeScript modules in a temporary test page. Use
`npm run dev` in another terminal, then run
`BASE_URL=http://127.0.0.1:5173/ node scripts/check-personal-store.cjs`.

These are digital tests with Chromium and emulated widths. They do not
establish real iPad or Pencil behaviour, or the foldability of physical paper.
