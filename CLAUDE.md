# CLAUDE.md

Instructions for Claude when working in this repository.

## What this repo is

A standalone, static copy of the **Campus IT Readiness Map**. It is designed in a Claude design artifact
(Claude Design canvas, artifact slug `422ad198-8a22-489c-9cf5-7d2cad3e3b2b`, file `project/Main.dc.html`).
This repo keeps that design split into small files in `src/`, and builds from them a plain web page (`index.html`)
that runs in any browser and on GitHub Pages.

The owner keeps designing in the canvas, so the canvas and `src/` must hold the same design. The standalone page must
behave exactly like it. `index.html` is built: never edit it by hand. Edit `src/` (file map in `src/README.md`), or
`tools/runtime.js` for standalone-only features. There is no `Main.dc.html` in the repo any more; `npm run build` makes
it as `build/Main.dc.html` (not committed) for the canvas.

## Changing the app

1. **Pull first**, so canvas edits by the owner aren't lost: step 1 below. Commit what it brings.
2. Edit the files in `src/`. Put new code in the file for that feature. A new file must be added to `src/order.json`.
3. `cd tools && npm install && npm run build`, then test (step 5 below).
4. **Send it to the canvas**: publish `build/Main.dc.html` as `project/Main.dc.html` (`publish_files`, mode patch). On a
   conflict the canvas has changed: with your work committed, pull again and look at `git diff src/`, because the pull also
   undoes your own changes that the canvas doesn't have yet. Restore those, then build and publish again.
5. Commit `src/` and `index.html` together and push to `main`.

## "Update it" = sync the design to this repo

When the owner says the design is updated ("update it", "push it to GitHub"):

1. **Pull** the latest `project/Main.dc.html` from the artifact to a file outside the repo, then
   ```sh
   cd tools && npm run pull -- /path/to/Main.dc.html
   ```
   It puts each changed line in the `src/` file it belongs to, and stops if `src/` has uncommitted changes. Read its "Check:"
   lines: new code that sits between two files goes to the end of the first one, so move it if it belongs elsewhere.
   Save `project/canvas.json` as `canvas.json` in the repo root. Summarize what changed (`git diff src/`).
2. **Rebuild** `index.html`: `cd tools && npm install && npm run build`.
3. **Check the runtime still fits** the design (see "How the build works"). If the design uses a new
   template feature (a new `sc-*` tag, a non-path `{{ }}` expression, new event props), extend `runtime.js`.
4. **Check the default data.** If `sampleData()` changed in the design, regenerate the demo files, which are
   one map per file and one template per file (see below). Otherwise the site keeps showing the old sample.
5. **Test** in headless Chrome. Check page load with no console errors, Presentation, Tracking and Edit
   modes, editing, box select and duplicate, the Display panel, and demomap/demosop loading over HTTP
   (`python3 -m http.server`). The `fetch` loading is skipped on `file://`.
6. **Commit and push** to `main`, describing the design change in the commit message.

## How the build works

- `tools/src.js` joins `src/` in the order of `src/order.json` into one design text (the same as the canvas's
  `Main.dc.html`; pull and build keep it identical), and checks each JavaScript file for syntax errors.
- `tools/build.js` takes that text and pulls out:
  - `<helmet>` contents → `<head>` (fonts and CSS),
  - the template between `</helmet>` and `</x-dc>` → parsed with a small case-preserving HTML tokenizer
    into a JSON tree (`DC_TEMPLATE`). It doesn't use the browser HTML parser, which would drop `<sc-for>`
    inside `<select>`.
  - the `<script type="text/x-dc" data-props=…>` logic (`class Component extends DCLogic`) and its
    `data-props` tweak spec (`DC_PROPS` defaults, `DC_PROP_SPEC`).
  - other `<script src="/_blob/…">` lines in the design's head (three.js for the Realistic 3D look) → inlined
    from `tools/vendor/` through `tools/vendor/vendor.json`, which maps each blob address to a local file.
    The build stops on a head script it can't map. Keep the design's blob uploads and `tools/vendor/` the same version.
- `tools/runtime.js` is the tiny runtime that replaces Claude's `support.js`:
  - `DCLogic` = `preact.Component`. `render()` = template tree + `this.renderVals()`.
  - Supports `{{ dotted.path }}` bindings (whole-value keeps type; mixed strings interpolate), `<sc-if value>`,
    `<sc-for list as>`, and strips `hint-*` attributes. `onChange` is mapped to `onInput` (React semantics).
  - Preact 10 (MIT) is inlined into `index.html`, so the page is a single file.
- Standalone-only features in `runtime.js` must be **kept on every rebuild**:
  - **demomap/** loading of maps, one file per map (below).
  - **demosop/** loading of SOP templates, one file per template (below).
  - **Display panel** (an icon in the top bar, placed over the empty `.dctw-slot` in `html/header.html`) with the design's tweaks (typeface,
    labelScale, showNames…), built generically from `data-props`. Choices are saved in localStorage
    (`campus-it-readiness:tweaks`).
  - **Download this map (.json)** and **Download this template (.json)** buttons in the Display panel.
  - **config.json** (owner's default settings: look, light, labels, presentation view, starting role, and the Display tweaks),
    read by `dcLoadConfig` before mounting. Browser choices win; untouched settings follow the file
    (`campus-it-readiness:config-seeded` records what was applied). Only changed tweaks are saved.

## Data format the owner wants

- **Maps: one file per map** in `demomap/`, listed in `demomap/index.json` (e.g. `["main-campus.json"]`).
  A map file is the map object itself: `id`, `name`, `mapW`, `mapD`, `buildings`, `roads`, `greens`,
  `skybridges`, `movers`, `traffic` (routes, signs, versions and `periods` = times of day; a route's `periods`
  lists the times it is used, none = all day), `parking` (`groups`, `zones` with `kind` park/none, `routes`),
  `ground` (`base`: '' = the look's normal background, or gravel / asphalt / grass; `areas`: `{ id, surf, pts }` polygons in map units, last one on top),
  and whatever new fields the design adds. Straight and curved roads may carry `lanesA` / `lanesB` (lanes on the left / right
  of the road's long axis, on a curve the outer / inner side; 0 = one-way; missing = 1), `hA` / `hB` (height in metres of the road's surface at its two ends, A = the west or north end of an unturned road, or where a curve's angle starts; see **Road heights**), `lvl` (1 = a bridge; maps from before heights have only this: roads that cross at different levels don't join, and cars go under), `median`, `medianW`, `medianWalk`.
  A standalone Road median (`shape: 'median'`) may carry `walk: true` (a paved path along its middle). Roads and medians may carry
  `walkW` (walkway width, units; missing = 52% of the median) and `walkPos` ('a' / 'b' = along that side's edge, missing = middle; on a
  Road median side A is the top of an east–west one and the right of a north–south one, as in `roadSides`). Parking lots (`shape: 'lot'`) may carry `stallW`, `stallD`, `lineW` (units)
  and `stallAng` (degrees, 30–90; 90 = square stalls), and `rows: 1` (single row; `rowSide: 'b'` puts it on the bottom/right side, else top/left). Solar parking (`shape: 'solar'`) may carry `panD` (size of each panel across its row, units; missing = 20)
  and `panGap` (gap between panels; missing = 7), see `solarRows`. **Never** use one big multi-map export
  file. Map files don't need `templates`, which come from demosop.
- **Moving cars:** a car in `movers` may carry `area: { x, y, w, d }` (middle and size of a box, map units): it stays on the roads inside
  (`netArea` in road-network finds them; a box with under 20 m of road counts as no area). **Follow** (`_fol` in app/moving-cars) moves
  the camera without rendering the page again; the view in the state only follows in steps, so read `folView()` while it is on.
- **Road heights** (road-network): a road with `hA` / `hB` slopes evenly between them; roads that cross with `ROAD_GAP` (2.5 m) or more between them
  don't join, else they do. A road without heights that meets a raised one ramps down from it at `ROAD_RAMP` (6%) or, if it is short, evenly to its other end. Roundabouts
  stay at 0. In the network an edge has `za` / `zb` and `hi`, `roadZ(e, u)` gives the height along it, `netPos` gives a car `z` and `tip` (its slope), and `e.tie` keeps a slip road
  level with the road beside it while they touch. `deck` is the old bridge without heights (it is drawn as before, `BRIDGE_LOW` up). When you save a height, use `setRoadHeight`: it moves the raised roads that go on from there along, and keeps
  `lvl: 1` on raised roads for older copies of the page. Only Realistic 3D shows heights; the flat looks order roads by height (`tiers`) and draw a shadow.
- **Lanes at a join** are worked out while drawing, never saved: `lineUpLanes` (road-shapes) gives each road end a small
  sideways shift (`e.oa` / `e.ob`, up to about 4 m; `netPt` adds it for cars and drawing alike) so that the lanes that go on
  line up, and `laneChange` draws the outside lane that ends or begins (`N.taper` is a list of lane matches). Cars pick their
  lane in the next road through `N.links` (`laneInto` in road-network).
- **OpenStreetMap import** (Edit > This map > Import from OpenStreetMap, code in `src/js/osm-import.js` and `src/js/app/osm-import.js`): Overpass
  first, then the main OSM API in ~500 m tiles, or an uploaded .osm/.json file. Imported maps carry `geo`
  (`src: "osm"`, `lat`, `lon`, `wM`, `dM`, `north` = degrees clockwise from map top to true north, `at`), which shows the
  required "© OpenStreetMap contributors" credit on the map and offsets the compass. Map sides go up to `MAP_MAX` = 18000 units (5000 m).
  `osmLanes` reads oneway (also -1), lanes, lanes:forward / backward; bridges get `lvl`, and 7 m of height (`OSM_BRIDGE_UP`) where they pass over another road, a closed roundabout becomes one `round`. Bends in roads become `curve` pieces (circle fit, radius up to ~550 m; gentler bends stay straight pieces); walkways stay straight.
  Power substations become gravel yards. Simple roads (`o.simple`, on by default): ways that continue each other are joined (also
  through junctions when one way of the same road goes on), looser curve/straight tolerances, straights run through junctions,
  crosswalks dropped. Parking lots are never merged (the owner will add parking detail).
  `demomap/fab21.json` (also in the design's `BUILTIN_MAPS`, id `m-osm-fab21c`, `was` = marks of each road before earlier corrections, `also` = new roads that come in with a corrected one, so that saved copies get the new roads and edited ones stay (`freshRoads`); it `replaces` the older `m-osm-fab21b`
  in saved data through `addBuiltinMaps`) is cropped to Dove Valley Rd / 43rd Ave / 51st Ave / 303 Loop (center 33.7773,-112.16225,
  2140 × 1980 m). It was made with the same code from data downloaded through the OSM API (Overpass fails through the sandbox proxy).
- **Current look on big maps:** maps over 3600 units (`cssDepth < 1`) scale depth by zoom (`scale3d(zoom, zoom, zoom)`), like
  Realistic 3D, or the near edge passes the camera (perspective 2200px) and the far side is squeezed. `fitView` passes
  `depthScale: true` for them.
- **Locks:** an object may carry `lock: true`, and a map `locks` (`{ b, r, g, m }`, each true = that kind can't be moved here).
- **Traffic versions** also hold `closures` and `periods`. Older versions without them are still read.
- **Roles** (`src/js/roles.js`): Viewer, Security, Budget, Construction and Operation team, Admin. `roleAllows` in `src/js/app/roles.js` is
  checked in `setData`, so every edit goes through it; a change that skips `setData` needs its own `can(...)`. Roles guide people and are not
  protection. Never add a password to the page.
- **Team work** (`src/js/team-work.js`): `TEAMS` lists each team's parts of the map. A team's file has `kind: 'campus-team-work'`, `team`, `mapId`,
  `base` (its part as it was when the team opened the map) and `work`. Items are compared by id, base against both sides; ticks merge step by
  step. A new team needs a `TEAMS` entry, its rights in `ROLE_CAN`, and its fields in `teamOnly` and `teamApply`; saving, opening and the admin's
  review are shared. Security's older files (`kind: 'campus-layers'`) still open.
- **Inside of buildings** (`src/js/inside.js`, `src/js/inside-3d.js`, `src/js/app/inside.js`, `html/inside.html`, `html/inside-panel.html`): `building.inside` is one
  flat list of items `{ id, f (floor), k (kind), x, y, … }` in **metres** from the building's north-west corner, not map units. Missing = nothing drawn.
  Kinds are in `IN_KIND`, the tools in `IN_ADD`; a new kind needs an entry in both and, for its own look, a case in `inParts` (plan) and `MAKE` (3D).
  Every change goes through `inPatch`. `mode: 'inside'` without `inB` shows the campus with the list; with `inB` the campus view leaves the page
  (`nt.out`), and `leaveInside` brings it back with the same view. Undo never changes the campus unseen from inside (`histStep`).
  Turning or mirroring a building must go through `insideTurn` / `insideFlip`. Demo insides (`src/js/inside-demo.js`) are made up; never add a real layout.
- **Purchase requests** are entries in `budget.pos` with `pr: true`. Money used always goes through `poOrders(b)`, which leaves them out: the owner's
  rule is execution rate = used ÷ received, with used = orders.
- **Opened from disk** (`src/js/disk-copy.js`): Chrome can lose the last localStorage write on a quick reload of a `file:` page, so a copy goes to
  IndexedDB there. Call `copySave()` after saving anything new that matters.
- **Suggestions** (`src/js/suggestions.js`): kept beside the maps in `campus-it-readiness:suggestions`, not in the map data, so Undo leaves them
  alone. Files only, by the owner's choice: no server. Items and votes merge by id, one vote per browser, newest wins. Accepted / declined
  marks are taken only from an admin's map file. Votes never approve anything.
- **Camera:** zoom, orbit and pan go through `camSee` / `camAt` / `camHold` / `camNorm` (pure) and `camZoom` / `camTurn` / `camGlide` / `zoomToPts`.
  When depth scales by zoom (`camDeep()`: Realistic 3D, or a map over 3600 units) the view also carries `panZ`, which keeps the spot you zoom to at
  the same distance; without it, near parts of a big map end up behind the camera. The CSS (`camTf`) and the three.js camera must use the same
  formula, or clicks miss what is drawn. Typed zoom commands (Z, then W / O / E) are `state.zc` + `zcKey` / `zcDown`.
- **Ground areas** (Edit > Ground, code in `src/js/ground.js` and `src/js/app/ground.js`): always below every object. Current look: one SVG at translateZ(0.2px) (`gaRender`);
  phones on big maps: painted first in `drawFlatRoads`; Realistic 3D: `makeArea`, drawn right after the map plate (`renderOrder` below 0) with no depth
  test or write, so objects always cover it without flicker. Keep the plate and areas first in the render order. Areas are picked by position (`gaHit`), not
  by DOM elements, and only in the Ground tab, so they never get in the way of selecting objects.
- **Phones and big maps:** on touch devices (`isTouchDev()`) the app starts on a small map in the Current look (safe start).
  A map over `BIG_MAP` (4000 units) a side asks first (`bigAsk`, a centered modal). In the Current look such a map on a touch device
  (`flatOn()`) paints roads/walks/lots/yards on one `<canvas data-roadcv>` (`drawFlatRoads`, at most `FLAT_PX` = 3072 px) and leaves
  the road elements out except in Edit mode, because one graphics layer per road crashed iOS on Fab 21. The roads themselves are one drawing for all three ways of drawing: `roadNet` joins them, `roadArt` (`road-shapes.js`) makes the shapes, and `roadPaint` (one SVG, sized by `sizeArt`, and the flat canvas) or `makeRoads` (Realistic 3D) paint them. A road's own element only takes clicks. Keep `drawFlatRoads` in step
  with the road CSS when road looks change. `campus-it-readiness:opening` marks a map (or a switch to Realistic 3D) while it opens;
  if it is still set on the next start, the safe start is used on any device.
- **Units:** positions and sizes in map files are map units, **3.6 units = 1 metre** (`U_PER_M`). The Edit panel shows
  metres and converts; the data stays in units. Plants are drawn at real height through `GREEN_REAL`.
- **SOP templates: one file per template** in `demosop/`, listed in `demosop/index.json`.
  A template file is `{ id, name, stages, steps }`. File name = slugified template name.
  demosop templates win over same-id copies inside map files.
- To regenerate them from the design's `sampleData()`, load the built page headless and use
  `pack(sampleData())` → write each map (without templates) to `demomap/<slug>.json` and each template to
  `demosop/<slug>.json`, then update both `index.json` files.
- **Logos** for buildings can live in `demologo/`, listed in `demologo/index.json` (file names, or
  `{ "file", "name" }`). Unlike demomap/demosop, this is loaded by the design's own logic (`loadDemoLogos`),
  not by `runtime.js`, so it needs no runtime change. Where the folder can't be fetched, the picker falls back to
  `DC_DEMO_LOGOS` (embedded by `build.js` from `demologo/`; rebuild after changing the folder) or, in the design canvas,
  to `BUILTIN_LOGOS` in the design. Keep the sample logos generic (no real brands).
- The loader also accepts full Export/Import JSON and `?map=<name>` (single file). Those are kept for
  compatibility, not as the preferred format.

## The look of the page

The owner asked (December 29) for a calm page: one slim bar, icons in place of words, names on hover, neutral colors (`css/quiet.css`, the last
style file). They also asked to **keep the page's title in view** ("so people know what this is for"): `h1.ttl` in `html/header.html`, on a phone too.
For anything new:
- A button is `<button class="ib" data-tip="Its name">` with an 18 px line icon and `<span class="wd">Its name</span>` for screen readers and the
  tests. `js/tips.js` shows `data-tip` on hover, on keyboard focus and on a long press. Don't use `title` for icons. The main action of a form keeps its words (`btn primary`).
- An explanation is a round question mark: `<button class="ib why" data-read="1" data-tip="…">`. Warnings, errors and results stay in view as text.
- Group icons in `.hrow` (a heading with its icons) or `.acts`. Strong color is for data and state, not for decoration.

## Guides

`docs/guide.md` (admins, every feature) and `docs/guide-for-everyone.md` (viewers and the security team). Update them with every
user-facing change. Their pictures come from `tests/pictures.mjs`, demo maps and made-up names only. On GitHub, a commit message with
`[pictures]` takes them again. `tests/browser.mjs` checks the page in Chrome.
`tests/drag.mjs` clicks and drags the biggest and the smallest building in Safari's engine, Firefox and Chrome and judges by what is drawn
(on GitHub: "Drag check"). The page starts in Realistic 3D (`config.json`), so a test of the Current look has to ask for it with `setLook`.

**Dragging and flying.** A drag of buildings or plants goes through `slide` in `src/js/app/slide.js`: it moves only those elements (and the
same objects in Realistic 3D), and the map data follows after 160 ms of rest or on release. So during a drag `state.data` can be behind what
is on the screen; call `slideEnd(this.drag)` before anything that needs the data to be right. A camera flight goes through `camFly`
(`src/js/camera.js`), which keeps one point on a straight way across the screen: never mix pan and zoom separately. Whatever draws at the
size of the map area has to be drawn again when that size changes, not at the next click (`attachWheel` does it for the page).

**Camera route.** `map.intro = { views, secs }` (`src/js/camera-route.js`, cleaned by `normIntro`). A view is kept by its ground point, angles and how
much of the map it shows, so it is right in both looks and on any screen. `_fly` is the flight; everything else that moves the view has to call
`introStop()` first. Checked by `node browser.mjs route`.

**Web and disk start differently.** `config.json` is read over HTTP only: there the page starts in Realistic 3D with animation on, from a folder in the
Current look with animation off. Always test speed and dragging as on the web. Everything that moves waits during a drag (`held`).

**Speed of Realistic 3D.** Working the shadows out again (`shade`) costs as much as several pictures: never call it for something that moves
all the time, such as cars. `pace` makes the picture coarser where pictures come slower than about 22 a second. `tests/pace.mjs` compares the
newest page with an older one.

**Dragging.** A dragged object goes exactly as far as the pointer: no grid steps, no pull into line (the owner asked for that; don't bring
them back). Until a drag has begun, `steady` (`src/js/app/steady-pointer.js`) wants a leap of more than 80 pixels borne out by the next report;
after that every report counts at once. The place a drag counts from is always within a few pixels of the press, never wherever the first
move happened to be. `tests/saved.mjs` opens the page in a browser that has used older versions (their saved map, settings and open tab).
The panel beside the map changes its width without a transition: the map is centered in what is left, so a slow change slides it under the pointer. Entering
Edit map fits the view in the same update (`_fitNow`, `componentDidUpdate`), never with a flight.

## Website

`.github/workflows/website.yml` must be the same file in every branch. A push asks the default branch to rebuild the whole site; only main's copy
builds and publishes. In each folder the browser storage prefix `campus-it-readiness:` is changed to `campus-it-readiness@<folder>:`, so every
storage key must start with that prefix.

## Release notes

`RELEASE_NOTES.md` lists what changed each day, newest first, in plain words for the owner (dates in
Phoenix time). Add to it in the same commit as every user-facing change.

## Behavior notes and gotchas

- **Roof halves:** each building has `splitDir`. `"ew"` (the default, also used when the field is missing)
  means the dividing line runs east–west, so the halves are **north / south**, and the first half is drawn on
  the **south** side. `"ns"` means the halves are **west / east** (first half west). The default must stay north/south.
- **Browser storage wins.** Saved edits in localStorage (`campus-it-readiness:v1`) take priority over
  built-in defaults and demo files. Newly listed maps/templates are added as new tabs/templates, but changed
  content only shows after **Reset** in Edit mode or clearing site data. When the owner says "it's not
  showing the new ones", check this first.
- Buildings carry their own copy of steps. Changing a template doesn't rewrite steps already on buildings.
- `fetch` of demo files only works over HTTP(S), not `file://`.
- The repo is private. GitHub Pages is not enabled. The owner decides whether to make anything public.
- Claude's GitHub access cannot create repositories. It can push to this one.
