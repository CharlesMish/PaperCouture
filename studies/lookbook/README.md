# My lookbook

Open **Lookbook** in a diorama and name the current picture. **Save look**
adds a new page. The gallery lives in this browser and website, including
the local server address when using a downloaded build. Clearing site data
also clears its pages.

Select a page to see the photograph and the worn pieces with their paper
sizes. **Compare** places another page beside it. **Download spread** keeps
both full frames and their names in a single PNG. **Download PNG** on a
single look gives the scene photograph without a border or captions.

To wear a look again, choose **Restore look**. From the full gallery or
another diorama, **Review in scene** first opens the right scene for that
look. Nothing is applied until you choose **Restore look** there. The
scene's own Undo brings back the previous outfit.

## How it works

- Each picture and its arrangement are captured together. The stage owns the
  snapshot, the still photograph, the saved light, and the restore callback.
  The lookbook does not redraw clothes or bypass the scene's reader.
- IndexedDB stores the thumbnail card and its full photograph and arrangement
  in one transaction. Browsing the shelf initially reads only the cards.
- Garments refer to their papers in this browser. Keep exports of personal
  papers as well as photographs. A PNG carries the picture alone.
- The gallery opens other stages by local study slug and numeric page ID.
  The stage only offers to restore a page matching its own scene key.
- Removing a page requires an explicit confirmation. Both records are
  removed together, leaving the scene, workshop board and papers alone.

## Browser check

Run `node studies/lookbook/check.cjs` against a served production build.
It accepts the same `BASE_URL`, `PLAYWRIGHT_MODULE`, `CHROMIUM` and
`OUT_DIR` settings as the editable-scenes browser check. The test uses a
fresh browser context and real scene controls.
