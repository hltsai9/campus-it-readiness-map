# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness status (IT ready, In progress, Blocked, Not started), with an SOP checklist, milestones and an editor for each building.

**Open `index.html` in any browser.** It is a single self-contained page (fonts load from Google Fonts), and it also works as a GitHub Pages site.

Changes you make (ticked steps, edits, new maps) are saved in your browser's local storage. Use Export / Import in Edit mode to move data between browsers.

## Demo map data (`demomap/`)

When the page is served from a web server (GitHub Pages, or `python3 -m http.server` locally), it starts from `demomap/map.json` instead of the built-in sample data.

- The JSON format is exactly what Edit mode's **Export** produces and **Import** accepts. To make a demo, build the map in the page, export it, and save the text as `demomap/map.json`.
- Add more files and pick one with `?map=<name>`, for example `index.html?map=north` loads `demomap/north.json`. Each named map keeps its own saved edits.
- Edits saved in a browser take priority over the file. To see a changed file again, use **Reset** in Edit mode or clear the site's storage.
- If the file is missing or isn't valid map data, the page falls back to the built-in sample.
- Browsers block this loading when `index.html` is opened directly as a file (`file://`), so the built-in sample is used then.

## Files

- `index.html`: the standalone map page
- `Main.dc.html`: the original design source from the Claude design canvas
- `canvas.json`: canvas layout metadata
- `demomap/map.json`: default demo data (currently the sample campus)
- `tools/`: script that rebuilds `index.html` from `Main.dc.html` (`cd tools && npm install && npm run build`)

The standalone page uses [Preact](https://preactjs.com) (MIT License), bundled inline.
