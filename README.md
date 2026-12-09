# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness status (IT ready, In progress, Blocked, Not started), with an SOP checklist, milestones and an editor for each building.

**Open `index.html` in any browser.** It is a single self-contained page (fonts load from Google Fonts), and it also works as a GitHub Pages site.

Changes you make (ticked steps, edits, new maps) are saved in your browser's local storage. Use Export / Import in Edit mode to move data between browsers.

## Display settings

The **Display** button at the top right (in the map tab bar) holds the design's tweaks: typeface, label size and whether building names show on labels. Choices are remembered in each browser. The defaults come from the design.

## Demo map data (`demomap/`)

When the page is served from a web server (GitHub Pages, or `python3 -m http.server` locally), it starts from the maps in the `demomap/` folder instead of the built-in sample data. Every map in every listed file shows up as a tab.

**To add a map:**
1. Build the map in the page, then use **Export** in Edit mode and save the text as a new file, for example `demomap/north.json`.
2. Add the file name to `demomap/index.json`:
   ```json
   ["map.json", "north.json"]
   ```

Notes:
- The JSON format is exactly what **Export** produces and **Import** accepts. A file can hold one map or several.
- A static site can't list a folder, so `index.json` is what tells the page which files to load. Without it, only `demomap/map.json` is loaded.
- If two files use the same map or template id, the later one is given a new id automatically.
- Edits saved in a browser take priority over the files. Maps from newly listed files are still added as new tabs. To reload everything from the files, use **Reset** in Edit mode or clear the site's storage.
- `index.html?map=north` still opens only `demomap/north.json`, if you ever want a single map.
- Files that are missing or aren't valid map data are skipped. If nothing loads, the built-in sample is used.
- Browsers block this loading when `index.html` is opened directly as a file (`file://`).

## Files

- `index.html`: the standalone map page
- `Main.dc.html`: the original design source from the Claude design canvas
- `canvas.json`: canvas layout metadata
- `demomap/index.json`: list of map files to load as tabs
- `demomap/map.json`: default demo data (currently the sample campus)
- `tools/`: script that rebuilds `index.html` from `Main.dc.html` (`cd tools && npm install && npm run build`)

The standalone page uses [Preact](https://preactjs.com) (MIT License), bundled inline.
