# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness status (IT ready, In progress, Blocked, Not started), with an SOP checklist, milestones and an editor for each building.

**Guides, with pictures:** [every feature, for admins](docs/guide.md) and [for everyone else, including each team](docs/guide-for-everyone.md).

**Fab 21 roads:** [compared with Google Maps and OpenStreetMap](docs/roads-check.md).

**Open `index.html` in any browser.** It is a single self-contained page (fonts load from Google Fonts), and it also works as a GitHub Pages site.

Changes you make (ticked steps, edits, new maps) are saved in your browser's local storage. Use **Files** at the top right to move work between browsers.

## Roles, files and suggestions

**Working as** at the top right picks a role: **Viewer** looks, **Security team** also edits traffic and parking, **Budget team** phases, tranches, purchase requests and orders, **Construction team** progress, milestones and blocked flags, **Operation team** the inside of buildings, and **Admin** edits everything. A new visitor is a Viewer. A link can set the role (`index.html?role=security`, `budget`, `construction`, `operation`, `view` or `admin`), and so can `config.json`. Everyone can suggest new objects and vote on them; an admin accepts or declines.

**Roles are a guide, not protection.** There is no server and no sign-in, so the page can't check who someone is. That is why there is no password: it would be readable in the page. Each person changes only their own copy, and nothing reaches the admin's map until the admin takes it in.

Work travels as small files:

| File | Made by | Holds |
| --- | --- | --- |
| Map file | Admin, **Save this map as a file** | One map with everything on it, budget and purchase orders too, and its queue of suggestions |
| Changes file | A team, **Save my changes for the admin** | That team's part only, suggestions and votes |
| Suggestions file | Viewer, **Save the file to send** | Suggestions and votes |

A map file also works in `demomap/`. The suggestions in it are left out there.

## Website

GitHub Pages shows one version of the map for each branch, with a front page that lists them, newest first. A push to any branch updates the site, and a deleted branch disappears from it.

- **To turn it on:** in the repository, open **Settings > Pages** and set **Source** to **GitHub Actions**. Until then the site is built but not published.
- **Addresses:** each branch has a folder with its own name, such as `/easier-editing/`. A `/` or other sign in a branch name becomes a `-`.
- **Saved maps stay apart:** each branch's version keeps its own copy in the browser. Use **Files** to take a map from one to another.
- **New branches** get `.github/workflows/website.yml` from the branch they start from. A branch without that file shows on the site too, but a push to it doesn't start an update.
- Anyone who has the address can open the site.

## Display settings

The **Display settings** button at the top right (the sliders) holds the design's tweaks: typeface, label size and whether building names show on labels. Choices are remembered in each browser. The defaults come from `config.json` (below), then the design.

## Default settings (`config.json`)

`config.json`, next to `index.html`, sets how the page looks when someone opens it:

```json
{
  "look": "realistic",
  "light": "day",
  "labels": "names",
  "presentationView": "overview",
  "leftCards": false,
  "showNames": true,
  "labelScale": 0.65,
  "typeface": "Claude-like",
  "animation": true
}
```

| Key | Values | What it sets |
| --- | --- | --- |
| `look` | `"realistic"` or `"current"` | Look: Realistic 3D or Current |
| `light` | `"day"` or `"dusk"` | Light, for Realistic 3D |
| `labels` | `"names"` or `"cards"` | Labels on the map: names only, or status cards |
| `presentationView` | `"overview"`, `"construction"` or `"budget"` | View in Presentation mode |
| `leftCards` | `true` or `false` | Show the cards on the left |
| `showNames` | `true` or `false` | Show building names on the cards |
| `labelScale` | `0.6` to `1.6` | Label size |
| `typeface` | `"Claude-like"`, `"Source Sans + Serif"`, `"IBM Plex Sans"`, `"Inter"`, `"System UI"` | Typeface |
| `animation` | `true` or `false` | Cars, people, cranes and camera moves |
| `role` | `"viewer"`, `"security"`, `"budget"`, `"construction"`, `"operation"` or `"admin"` | The role a new visitor starts with |

Leave a key out to use the design's default. Notes:
- What someone picks on the page is remembered in their browser and wins over the file. Anything they never changed follows the file, also after you edit it. **Reset** in the Display panel puts the Display settings back to the file's values.
- A misspelled value is ignored (the browser console says which one).
- Like the demo folders, `config.json` is only read when the page is served from a web server, not opened as a file.

## Demo map data (`demomap/`)

When the page is served from a web server (GitHub Pages, or `python3 -m http.server` locally), it starts from the maps in the `demomap/` folder instead of the built-in sample data. Every map in every listed file shows up in the list of maps, under the map's name at the top left.

**To add a map (one file per map):**
1. Open the map in the page, click **Display settings**, then **Download this map (.json)**. That saves just that map, with the SOP templates it uses.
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
- Edits saved in a browser take priority over the files. Maps from newly listed files are still added to the list. To reload everything from the files, use **Reset** in Edit mode or clear the site's storage.
- `index.html?map=north` still opens only `demomap/north.json`, if you ever want a single map.
- Files that are missing or aren't valid map data are skipped. If nothing loads, the built-in sample is used.
- Browsers block this loading when `index.html` is opened directly as a file (`file://`).

## Logo folder (`demologo/`)

The building settings in Edit mode show a **From logo folder** button next to **Upload a logo**. It lists the pictures in the `demologo/` folder, and clicking one puts it on the building, the same as uploading it.

**To add a logo:**
1. Put the picture in `demologo/`, for example `demologo/north-campus.png`. PNG, JPG, WebP, GIF and SVG work. A square or wide picture with a transparent background looks best.
2. Add the file name to `demologo/index.json`:
   ```json
   ["sample-badge.svg", "north-campus.png"]
   ```
   To show a different name in the picker, write it as `{ "file": "north-campus.png", "name": "North campus" }`.
3. Commit and push (or reload the page if you're testing locally with `python3 -m http.server`).

Notes:
- A static site can't list a folder, so `index.json` is what tells the page which pictures exist. A file that isn't listed doesn't show in the picker.
- A picked logo is copied into the map's saved data, so it stays on the building even if the file is later removed from the folder.
- Entries that point outside the folder, or aren't picture files, are skipped. If a listed file is missing, the page says so when you pick it.
- When `index.html` is opened directly as a file (`file://`), the picker shows the folder's pictures as they were at the last build (`cd tools && npm run build`). The design canvas shows only the two sample logos.

## SOP templates (`demosop/`)

Each SOP template lives in its own file in `demosop/`, listed in `demosop/index.json`:

```json
["fab-cleanroom.json", "office-building.json", "utility-support.json", "data-center.json"]
```

A template file is `{ "id": ..., "name": ..., "stages": [...], "steps": [...] }`. If `id` is left out, the file name is used.

**To add or change a template:**
1. Edit it in the page (Edit mode, **SOP templates** tab), then click **Display settings**, pick it under **SOP template file**, and click **Download this template (.json)**. You can also copy an existing file and edit it by hand.
2. Put the file in `demosop/` and add its name to `demosop/index.json`.

Notes:
- Templates in `demosop/` win over any copy with the same `id` inside a map file.
- Each building keeps its own copy of its steps. Changing a template file updates the template library, which is used when a template is picked or re-applied to a building. It doesn't rewrite steps already on buildings.
- Browsers with saved edits get newly added templates. To pick up changes to existing templates, use **Reset** in Edit mode.

## Files

- `index.html`: the standalone map page. It is built from `src/`, so don't edit it by hand
- `config.json`: default look, labels and Display settings
- `src/`: the source files that `index.html` is built from: styles, page layout and code, one file per part (see [`src/README.md`](src/README.md))
- `canvas.json`: canvas layout metadata
- `demomap/index.json`: list of map files to load
- `demomap/main-campus.json`: the default map (the sample campus), one map per file
- `demosop/index.json` and `demosop/*.json`: SOP templates, one per file
- `demologo/index.json` and `demologo/*`: logo pictures that Edit mode can put on buildings
- `docs/`: the guides, their pictures, and the review and plan behind them
- `.github/workflows/website.yml`: updates the website when any branch gets a push (see [Website](#website))
- `tests/`: checks of the page in Chrome, and the script that takes the guides' pictures (run on GitHub by `.github/workflows/page-check.yml`)
- `CLAUDE.md`: how Claude syncs the design into this repo
- `tools/`: scripts that build `index.html` from `src/` (`cd tools && npm install && npm run build`) and bring changes from the design canvas into `src/`

The standalone page uses [Preact](https://preactjs.com) (MIT License), bundled inline.
