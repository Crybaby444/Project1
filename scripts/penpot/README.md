# Penpot import (local tooling)

Rebuilds the web app's screens (light theme, EN) in a Penpot file as editable layers: boards, text,
rectangles and vectors, plus a library of colours, text styles and components.

1. Start the local app (web on :3100, API on :4000), then capture every screen:
   `PENPOT_OUT=<out dir> node scripts/penpot/capture.mjs [--only <slug>] [--bp desktop|phone]`.
   It creates a few local test users (`@penpot.local.test`) and a deal for the signed-in screens, and
   writes one JSON tree, one PNG screenshot and the photos for each screen. Long lists and tables keep
   the first 8 rows plus a "+ N more" line, so the Penpot pages stay light.
2. Serve the output and the plugin: `PENPOT_OUT=<out dir> node scripts/penpot/serve.mjs` (127.0.0.1:4410).
3. In Penpot open the file, Plugins (⌘⌥P) → install `http://localhost:4410/manifest.json`, open it.
4. Click `1 · Library` once, then pick a page and `Resume section` (builds what is missing) or
   `Build section` (rebuilds the page). Reload the file after each page to be sure Penpot saved it.
   `Inventory` lists the boards per page and any screen still missing.
5. `Export key screens` saves PNGs of the five key boards into `<out dir>/penpot/`;
   `python3 scripts/penpot/side-by-side.py <out dir> home--desktop c--phone …` puts each next to the app.

Pages hold at most four screens (eight boards); big sections are split (`11 Admin / Users`, …), see
`PAGE` in `capture.mjs`. The admin panel is postponed: it is captured only with `--admin`.
