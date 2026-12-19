# Release notes

What was added or changed in the Campus IT Readiness Map, day by day, newest first.
Dates are in Phoenix time. The `budget-view` branch was merged into `main` on December 17.

## December 18, 2026

**Paste where you click, as many copies as you want**
- Paste (Ctrl+V / Cmd+V, or the Paste button) now asks you to click the spot on the map where the copies should go, then asks how many copies.
- The copies are spaced evenly in a line from the original to that spot, and the last one lands on the spot. They come in selected, so they are easy to find and move. Esc or Cancel stops it.
- Duplicate (Ctrl+D / Cmd+D) still puts one copy right next to the original.

**Undo and redo**
- New Undo and Redo buttons above the Select and Hand tools, in Tracking and Edit. Ctrl+Z (Cmd+Z on a Mac) undoes; Ctrl+Y or Shift+Ctrl+Z (Shift+Cmd+Z) redoes.
- One drag, one text box typed into, or one click counts as one step. Adding or deleting a map tab, Reset and Import can be undone too. Undo goes back up to 100 steps; the history starts fresh when the page is reloaded.
- While typing in a text box, Ctrl+Z undoes the typing in that box as usual.

**Your own object sets**
- In Edit, select several objects (for example a parking lot, walkways and a road median) and choose **Save as set** under Selected. Give it a name such as "Parking block".
- Sets show in a new **My sets** group at the top of Add to map. **Add** puts a copy in the middle of the view (or the closest free spot), selected so you can drag it into place. Rename or delete a set there.
- Sets can be built from sets: add a block a few times, select them all, and save that as "Whole parking lot".
- Sets work on every map and are saved with your data and in Export / Import. Buildings in a set come in with their steps cleared, like a paste.

**Default settings file (standalone page)**
- New `config.json` next to `index.html` sets how the page opens: look, light, labels, the Presentation view, the left cards, and the Display settings. See the README for the values.
- Defaults are now: Realistic 3D, building names as labels, and the left cards hidden.
- What someone picks on the page still wins in their browser; anything they never changed follows the file.

**Large maps are centered when they open (standalone page)**
- Bigger maps (like Satellite campus) used to open low and to the left, with the near corner cut off. `index.html` and `Main.dc.html` now fit and center any map size beside the cards, in both looks; switching looks re-centers the map if you haven't moved it.

## December 16, 2026

**Cars drive along the roads**
- Moving cars now follow the road network instead of looping back and forth on one straight road. Roads whose ends touch, cross or meet each other are joined, so cars carry on through straight roads, curved roads, intersections and roundabouts, and pick a way at each junction.
- Cars drive on the right side of the road, as in the US, and go counterclockwise around roundabouts.
- At the edge of the map a car leaves and comes back in on another road that reaches the edge. At a dead end it turns around.
- This works on every map, in both the current look and the Realistic 3D look (where moving cars now show too).
- A new car added in Edit starts in the right-hand lane. A car that is not near any road keeps its old back-and-forth path. Turning Animation off stops the cars.

**Satellite campus demo map**
- A third demo map tab, Satellite campus, traced by eye from a satellite picture of a construction campus: the road grid, the highway along the south edge with its ramps, fabs, warehouse, offices and support buildings, two gas plants with storage tanks, a substation, parking lots, solar parking, laydown yards, ponds, desert plants and moving cars.
- Names are generic (Fab A, Warehouse, Gas plant A, and so on) and can be renamed in Edit. Your own maps are not changed.
- The Satellite campus map now uses curved roads where the picture bends: the highway sweeps in one long curve, the ramps and the entry road bend, the west road curves into the main road, and road corners are rounded.
- The Satellite campus map is built into the page itself, so its tab also shows in the design and when the page is opened without a web server. It is added once; if you delete its tab, it stays deleted.
- Positions and sizes are approximate. Plants and cars are drawn larger than real so they show up, the highway is made of straight pieces, and the yards are simplified.

**New objects under Site**
- Solar parking: a parking lot covered by rows of solar panel canopies. Long and narrow ones turn their rows to match.
- Laydown yard: a bare dirt area with containers and stacks of material on it. A Gravel ground switch turns it grey.
- Storage tank: a white tank with a ladder, for gas plants and utility yards.

**Traffic routes layer**
- A Traffic switch, top right, shows or hides a layer of routes and signs drawn over the map, in either look. Drawing on it never moves buildings, roads or plants.
- In Edit, the new Traffic tab lets you draw a route by clicking points in driving order. Each route gets a name, its own colour, moving arrows, and Start and End labels. Drag a route's points or a sign to move them.
- Road closed and Detour signs can be placed, each with a short note such as "Until Jan 10".
- Save version stores the layer with the date and a note, such as "Gate 2 closed for trenching". Any saved version can be viewed, compared with the current one, or restored.
- Comparing two versions shows new routes in green, removed ones as red dashes and changed ones in amber over the old path in grey, with a list of every change.
- In Presentation, a Traffic routes card lets people pick which version to show, compare two versions, and turn single routes on or off. The current version is the default.

**Realistic 3D look**
- A Look switch lets you choose between the current look and a new Realistic 3D look. Both are kept.
- The realistic look has Daylight and Dusk.

**Building logos**
- Each building can carry up to 8 logos, set in the building settings: which wall or the roof, a 3×3 position, size, and small shifts.
- Logos can be uploaded, or picked from the `demologo` folder (files listed in `demologo/index.json`, when the map is opened from a web server).

**Objects you can add to the map**
- 12 Arizona native plants: palo verde, mesquite, ironwood, desert willow, saguaro, prickly pear, cholla, ocotillo, desert spoon, red yucca, creosote bush and brittlebush.
- Add to map is grouped into Site, Trees, Cacti, Succulents, Shrubs and flowers, and Moving.
- The buttons show icons only, with a Show names switch to add the names.
- New objects: Pond, Walkway (walking people snap onto it), Palm tree and Metal fence.
- Curved road: set its radius, width and how far it bends (15° to 270°), and turn it to any angle. Join several to make an S-bend.
- Road median: a raised curb strip with grass on top; set its length, width and angle and place it on a road.
- Roads, parking lots, ponds and fences can be turned to any whole degree.
- A roundabout's inner circle can be sized (the ring around it is the road), and there's no longer a tree in its middle in the realistic look.

**Placing and editing**
- A new object appears in the middle of the screen, or at the nearest spot that doesn't overlap anything.
- Several selected objects can be resized together by a percentage (−10%, +10%, or type a % and Apply).
- Mirror left–right and Mirror top–bottom flip one object, or several across the middle of the selection.
- Several sky bridges can join the same two buildings, and each one can be moved along the walls it joins.

**Map view**
- The map centres itself when the left cards are hidden and when the page is refreshed.
- A fab split into north and south halves now shows its First half on the south side.
- On-screen wording says "construction" instead of "SOP" (for example Construction progress and Construction templates).

**Demo maps**
- A second demo map, Desert roundabout: a roundabout 140 across, ringed with palms and native plants, with plants along the roads.

## December 15, 2026

**Budget view**
- Buildings belong to phases, and each phase has its funding tranches.
- A new Overview opens first in Presentation: planned, received, used on POs, execution rate and readiness, building cards with Done % and Used % bars, and a Needs attention list.
- New warnings, for example a tranche that should have arrived, or money spent ahead of the build steps.
- Tracking has three lists: Buildings, Waiting to be paid, and Phases. The right panel widens for them.
- Each phase can take a PO list upload (10 columns) with a preview before saving, and a template to download.
- Finished buildings that are fully paid show as Done.

**Display and layout**
- Display panel switches for Animation and Show the cards on the left.
- Card dates show the year.
- The right panel can be resized by dragging its edge.

## December 9, 2026

- Construction steps can be split into stages, and a fab can be tracked as two halves, each with its own status colour on the roof.
- Each building chooses which way its halves split (north/south or west/east).
- Label styles, comparing buildings, and a template editor.
- Demo maps and step templates load from the `demomap` and `demosop` folders.

## December 8, 2026

- First version of the map: buildings, roads and plants on a 3D campus, with Presentation, Tracking and Edit modes.
- A standalone `index.html` that opens in any browser.
- Select and hand tools, box selection, and copy, paste and duplicate in Edit mode.
- More than one map, shown as tabs.
- Display panel: typeface, label size and show names.
