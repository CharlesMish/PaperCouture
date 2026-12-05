# Scenes and separate studies — 1 December 2026

This is a dated release record. Its approval and verification apply to that
publication, not to later changes. The source-to-site procedure is recorded
under [Publication contract](#publication-contract).

Charlie authorized merging the reviewed PR #54 / figure-study / #55 / #58 stack and updating the existing website.

## What ships

- Five main scenes: Fish Market Saturday, Before the Recital, The First Plum Blossom, At the Print Fair and First Tracks.
- Paper studies has its own page: `studies/index.html`, linking to A Little Rain and the Bookmark doll. Both keep their existing save rules. A rain invitation uses `?scene=a-little-rain`, asks before replacing an arrangement and is consumed before a reload.
- The rain canopy uses Copper fleck. Handle paper, fold geometry, pose, scale and grip are unchanged. Its authored board rebuilds byte-identically from its revised recipe. The other five board files are unchanged.
- Relative local builds and the website's `/play/paper-couture/` base both have working navigation between home, studies and Bookmark.
- The Wi-Fi launcher looks up the selected route without sending a UDP payload and retains a hostname fallback. START-HERE explains the Mac command and why only the newest ZIP should be used with newer saved boards.

## Verification

Typecheck, full `npm test`, production build and all four launcher tests pass.
Browser checks rerun for scene entrance (including 320/390/820/1280px layouts), rain opening/carrying/refolding/Undo/reload, and Bookmark. The rain recipe rebuild passes. The new studies check covers responsive images, both study links and return navigation; the website-base build is also checked.

This executor's interactive preview has WebGL disabled. The browser checks therefore use a disposable Chromium with software rendering and a file-backed transport serving the actual built assets; no app behavior is mocked. Claude independently passed all 24 preceding browser checks at 3aa11f1. This pass does not claim a fresh full rerun of that suite, Safari, an actual iPad/Pencil, or physical paper.

## Publication contract

PaperCouture is the editing source. The separate CharlesMish/cmish.dev repository imports an exact source-main commit into `vendor/play/paper-couture` and records hashes in `vendor/play/sources.json`. Its importer now includes studies, Bookmark, the figure helpers it imports, and new TypeScript checks. The website build keeps the existing origin and board storage. Confirm the live `build-info.json` before calling publication complete.

## Still a study

The copper paper exposes the pleats more clearly; it does not fix the polygonal open edge, add a canopy tip, or certify foldability. The open canopy is about 9.4 layers and the handle reaches 15. Both need a physical paper trial before being called a simple fold. These limitations are visible on the studies page.
