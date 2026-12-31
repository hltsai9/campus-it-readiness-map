# Source files

The map page is built from the files in this folder. Edit these, never `index.html`.

```sh
cd tools
npm install        # first time only
npm run build      # joins src/ into ../index.html, and into ../build/Main.dc.html for the design canvas
npm run check      # looks for mistakes, and says if index.html is behind src/
npm run pull -- <Main.dc.html>   # brings a design file from the canvas into src/
```

`order.json` lists the files in the order they are joined. A new file does nothing until it is listed there.
Order matters in `css/` (a later rule wins) and in `html/` (some files open an element that a later file closes).

## Where things are

**`css/`**: styles, one file per part of the page or map. `base.css` comes first. `small-screens.css` and `quiet.css` (the calm look: bar, icons, panels) come last.

**`html/`**: the page's layout.

| Files | What they show |
| --- | --- |
| `header` | The bar at the top: title, list of maps, screens, saved mark, Files, Display, working as |
| `map-scene*` | What is drawn on the map: ground and roads, buildings, other objects, parking / ground / traffic layers, labels |
| `map-overlays`, `map-view-options`, `map-layer-cards`, `map-controls` | Cards and buttons on top of the map |
| `map-tools` | While editing: tools on the left, handles, the toolbar beside a picked object, the line of help, and the outlines of suggested objects |
| `track-*` | Right panel in Tracking: buildings and unpaid list, budget phases, compare, one building's details |
| `edit-*` | Right panel in Edit map (Map = `edit-layout-*`, Ground, Templates) and in Traffic and routes (Traffic, Parking) |
| `suggest` | Right panel in Suggestions: the form, the queue, votes, the admin's buttons |
| `inside`, `inside-panel` | Inside a building: the plan or 3D with its tools, and the panel beside it with the list of buildings |
| `dialogs` | Files, a team's changes, Export, Import, OpenStreetMap import, and the large map question |

**`js/`**: data and calculations that don't touch the page's state.

| Files | What they do |
| --- | --- |
| `constants`, `units-and-steps`, `statuses-and-budget` | Shared settings, map scale, small helpers, status colors, budget rules |
| `builtin-maps-data`, `builtin-maps`, `sample-data`, `builtin-logos` | Data built into the page |
| `map-data` | Reads, cleans up and saves map data |
| `po-csv` | Reads purchase order files |
| `realistic-3d` | The Realistic 3D look (three.js) |
| `plants`, `logos`, `yards-lots-curves`, `road-lanes`, `closures`, `ground`, `parking` | One kind of map object each |
| `traffic`, `traffic-drawing`, `traffic-compare` | Traffic routes, signs and versions |
| `road-network` | Joins roads into one network with their heights, moves the cars along it, and keeps a car in its area |
| `road-shapes` | The drawing of the joined roads: rounded corners, bends, lanes that end or begin, lane lines, arrows. The Current look, the flat canvas for phones and Realistic 3D all use it |
| `geometry`, `big-maps-and-fit`, `camera` | Overlaps and bridges, fitting the map in view, large maps on phones, zoom and orbit |
| `camera-route` | The views of a map's camera route, and the smooth way through them |
| `osm-import` | Turns OpenStreetMap data into map objects |
| `inside`, `inside-3d`, `inside-demo` | The inside of buildings: what can be drawn and how, the 3D picture, and the made-up demo floors |
| `roles` | Who may do what, and where the role comes from |
| `tips` | The names of icons, shown on hover, keyboard focus or a long press |
| `team-work` | What each team may change, and how its work is compared and joined with the admin's |
| `disk-copy` | A second copy of the saved work when the page is opened from disk |
| `suggestions` | The queue of suggested objects: cleaning, adding up files and votes, outlines |
| `handles`, `add-list` | Resizing and turning by dragging, what a dragged object lines up with, and the list of what can be added |

**`js/app/`**: the app itself, one class split by feature. It holds the page's state and reacts to clicks and keys.
Each file starts with `class Component extends DCLogic {` and ends with `}`, so editors can read it on its own;
the build puts the parts back into one class. Give each method a name no other part uses (`npm run check` tells you).

| Files | What they do |
| --- | --- |
| `lifecycle` | Starting state, start-up and updates |
| `render-values` | Every value the `html/` files use as `{{ … }}` (the largest file, one long method) |
| `traffic-render`; also in `ground`, `parking` | The same, for those layers |
| `pointer`, `keyboard-and-paste`, `zoom-commands` | Mouse, touch and keys |
| `slide` | A drag of buildings or plants moves only those on the page; the map data follows when the pointer rests or lets go |
| `steady-pointer` | A wrong report of the pointer can't throw a dragged object across the map; keeps the last pointer reports for "Copy what the mouse did" |
| `camera`, `view-animation`, `looks` | Moving the view, Current / Realistic 3D |
| `camera-route` | The camera's flight before the presentation, and its list in Edit map |
| `selection`, `objects`, `add-objects`, `object-sets`, `save-and-undo` | Editing the map |
| `roles`, `files`, `suggestions` | Working as, saving and opening files, the review queue |
| `edit-tools` | Tools on the left, placing, handles, locks |
| `traffic-state`, `traffic-editing`, `parking`, `ground`, `logos`, `osm-import`, `moving-cars` | One feature each |
| `switch-map`, `maps-and-modes`, `construction-templates` | The list of maps, modes, SOP templates |
| `inside` | Drawing inside a building: tools, dragging, floors, and what the panel shows |
| `building-info`, `budget-editing`, `po-upload` | Progress, budget and purchase orders |

**`frame/`**: the few lines around the rest: page start, fonts, and the Display settings list (`3-script-start.html`).

Not here: `tools/runtime.js` (Display panel, loading of `demomap/`, `demosop/` and `config.json`) and `tools/vendor/` (three.js).
