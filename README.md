# Paper Couture

A scene-led paper-doll workshop. Choose an arrangement, make and change the
dolls' clothes, move the pieces and scenery, and photograph what you make.
**Fold a piece** keeps the folding table available without starting a scene.
See [the editable-scenes milestone](docs/editable-scenes/README.md) for its
compatibility comparison and validation. The app uses Three.js, TypeScript and Vite, with procedural papers and local
browser saves. No account, API key or backend is needed.

[The print collection](docs/atelier/README.md) shows how to bring your own
art into the workshop, try a piece under a coat and make a pair of photographs.
Seven playable moments lead into six settings, with daytime and evening
visits to the bookshop. In [Moon Garden](docs/moon-garden/README.md),
fold the jeogori and chima, combine six papers and hang the outfit on the stand.
The pinboards follow the collection.

![Paper Couture in five illustrated settings](docs/atelier/collection.webp)

## Run locally

Use Node.js 24 in this folder:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173/.
For an exported playable ZIP, follow its START-HERE instructions. The source
checkout uses the commands above.

## Play

- Open **Rain at the Bookshop** and try **My papers** on the wrap skirt.
  Switch to Lamplight, walk to the shop and save a look. **Fitting room**
  compares four tops with outerwear. **Lookbook** collects photographs
  and lets you restore an earlier outfit.
- The other **editable dioramas** are A Little Rain, the Plum pavilion, Before the
  Recital's waiting room and First Tracks. Each has the same piece selector,
  paper/size/Refold controls, Undo and Photograph, and keeps its own save. Lantern
  Lane opens in the pleated skirt with a wrap on the rail. The original Rain
  study keeps its tucked blouse and wrap skirt.
- Start with **Fish Market Saturday**, **Before the Recital**, **The First Plum
  Blossom**, **At the Print Fair** or **First Tracks**. Each offers a first action
  and room to rearrange. **Continue my board** resumes a saved arrangement;
  replacing one asks first and can be undone.
- Dress and pose the dolls. Pick one up with her outfit, move individual pieces,
  or choose **Doll only** under **Finish & photograph → Adjust dolls**. Cut-card
  scenery stays independently movable.
- Select a supported garment and choose **Refold** to change its paper, print
  placement or construction. Return it to the board, or cancel to keep the
  earlier version. Undo restores the previous piece after an applied edit.
- Use **Fold a piece** and **Browse pieces** for free folding. Work through the
  folds, use Back or Start over, inspect the finished piece in Display, and pin
  it to the board. **Guest papers** offers authored paper-and-fold combinations.
- Use **Finish & photograph** to choose the board's appearance and photograph
  the composition. Boards are stored in the current browser; they are not an
  account shared across devices.
- **Paper studies** opens A Little Rain and the Bookmark doll separately from
  the main scenes. The [short-sleeved blouse](docs/blouse/NOTES.md) has had
  a first hand fold and is available in **Browse pieces**.

See the illustrated [doll workshop](docs/doll-workshop/README.md) for dressing,
fit, Refold, scene invitations and study limitations. The
[collection reference](docs/COLLECTION_REFERENCE.md) links garment constructions,
paper studies, print positioning and their visual comparisons.

## Checks and production preview

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

The preview normally uses http://localhost:4173/. Serve the static `dist/` build
over HTTP; do not double-click its index.html. `npm test` covers numerical
geometry, controller, board and scene checks. Browser scripts in `scripts/`
run separately against a served production build, using `BASE_URL` and the
Playwright/Chromium setup shown in the relevant `.github/workflows/` file.
Do not assume every browser script is scheduled in CI. The doll-workshop notes
record the scene/refold checks and the limits of the dated verification.

Optional geometry tools include `npm run crease-pattern` and `npm run fold-metrics`.
The older Python capture tools use Python Playwright/Chromium; plots use numpy
and matplotlib. They are optional and are not required to run or build the app.

## Source map

| Area | Entry points |
| --- | --- |
| Scene entrance and main/study distinction | `src/ui/sceneEntrance.ts`, `src/scenes/index.ts` |
| Scene recipes and prepared boards | `src/scenes/`, `scripts/build-scene.cjs` |
| Arrangement state, snapshots and compatibility | `src/board/model.ts`, `src/board/snapshot.ts` |
| Board interaction and dressing | `src/ui/pinboard.ts`, `src/board/carry.ts`, `src/board/wornPanels.ts` |
| Refold table and return flow | `src/ui/refoldTable.ts`, `src/main.ts` |
| Scenery and board appearance | `src/board/scenery.ts`, `src/board/presentation.ts`, `src/board/decor.ts` |
| Fold registry and constructions | `src/fold/garments.ts`, `src/fold/accessories.ts`, per-design files |
| Rigid geometry and animation | `src/fold/engine.ts`, `src/fold/geometry.ts`, `src/fold/collapse.ts`, `src/fold/timeline.ts` |
| Reversible folding controls | `src/app/controller.ts`, `src/app/viewSwitch.ts` |
| Paper art and starting positions | `src/papers/`, `src/ui/printPositionPanel.ts` |
| Paper meshes, views and previews | `src/render/`, `src/ui/designPreviews.ts` |
| Separate studies | `studies/` (pavilion, gate, rain and recital share `studies/plum-stage/`), `experiments/figure/`, `experiments/placement/` |
| Numerical and browser checks | `scripts/`, `package.json`, `.github/workflows/` |

The six-step construction in `src/fold/construction.ts` belongs to the original
dress. Other garments have their own sequences. A digital fold or a printed
crease pattern is not proof of physical assembly or collision-free motion.

## Project guidance and records

[AGENTS.md](AGENTS.md) gives current guidance and targeted reading.
[HANDOFF.md](HANDOFF.md) indexes the current workshop references and historical
records; the accumulated handoff is optional research, not required onboarding.
For website work, use the [source-to-site publication contract](docs/doll-workshop/PUBLISH.md#publication-contract).
Past publication approvals and test results describe their specific releases.
