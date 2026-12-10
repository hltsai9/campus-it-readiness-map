# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness status (IT ready, In progress, Blocked, Not started), with an SOP checklist, milestones and an editor for each building.

**Open `index.html` in any browser.** It is a single self-contained page (fonts load from Google Fonts), and it also works as a GitHub Pages site.

Changes you make (ticked steps, edits, new maps) are saved in your browser's local storage. Use Export / Import in Edit mode to move data between browsers.

## Display settings

The **Display** button at the top right (in the map tab bar) holds the design's tweaks: typeface, label size and whether building names show on labels. Choices are remembered in each browser. The defaults come from the design.

## Demo map data (`demomap/`)

When the page is served from a web server (GitHub Pages, or `python3 -m http.server` locally), it starts from the maps in the `demomap/` folder instead of the built-in sample data. Every map in every listed file shows up as a tab.

**To add a map (one file per map):**
1. Open the map tab in the page, click **Display**, then **Download this map (.json)**. That saves just that map, with the SOP templates it uses.
2. Put the file in `demomap/`, for example `demomap/north.json`.
3. Add the file name to `demomap/index.json`:
   ```json
   ["main-campus.json", "north.json"]
   ```

A single-map file is the map object itself: `id`, `name`, `mapW`, `mapD`, `buildings`, `roads`, `greens`, `skybridges`, `movers`, plus an optional `templates` list. If `id` or `name` is left out, the file name is used. Templates a building refers to that no file provides are taken from the built-in defaults.

Notes:
- Files can be single-map files (from **Download this map**) or full exports (from Edit mode's **Export**, which holds every map). Both kinds can be mixed in `index.json`.
- A static site can't list a folder, so `index.json` is what tells the page which files to load. Without it, the page looks for `demomap/map.json`.
- If two files use the same map or template id, the later one is given a new id automatically.
- Edits saved in a browser take priority over the files. Maps from newly listed files are still added as new tabs. To reload everything from the files, use **Reset** in Edit mode or clear the site's storage.
- `index.html?map=north` still opens only `demomap/north.json`, if you ever want a single map.
- Files that are missing or aren't valid map data are skipped. If nothing loads, the built-in sample is used.
- Browsers block this loading when `index.html` is opened directly as a file (`file://`).

## SOP templates (`demosop/`)

Each SOP template lives in its own file in `demosop/`, listed in `demosop/index.json`:

```json
["fab-cleanroom.json", "office-building.json", "utility-support.json", "data-center.json"]
```

A template file is `{ "id": ..., "name": ..., "stages": [...], "steps": [...] }`. If `id` is left out, the file name is used.

**To add or change a template:**
1. Edit it in the page (Edit mode, **SOP templates** tab), then click **Display**, pick it under **SOP template file**, and click **Download this template (.json)**. You can also copy an existing file and edit it by hand.
2. Put the file in `demosop/` and add its name to `demosop/index.json`.

Notes:
- Templates in `demosop/` win over any copy with the same `id` inside a map file.
- Each building keeps its own copy of its steps. Changing a template file updates the template library, which is used when a template is picked or re-applied to a building. It doesn't rewrite steps already on buildings.
- Browsers with saved edits get newly added templates. To pick up changes to existing templates, use **Reset** in Edit mode.

## Files

- `index.html`: the standalone map page
- `Main.dc.html`: the original design source from the Claude design canvas
- `canvas.json`: canvas layout metadata
- `demomap/index.json`: list of map files to load as tabs
- `demomap/main-campus.json`: the default map (the sample campus), one map per file
- `demosop/index.json` and `demosop/*.json`: SOP templates, one per file
- `CLAUDE.md`: how Claude syncs the design into this repo
- `tools/`: script that rebuilds `index.html` from `Main.dc.html` (`cd tools && npm install && npm run build`)

The standalone page uses [Preact](https://preactjs.com) (MIT License), bundled inline.
