# Release notes

What was added or changed in the Campus IT Readiness Map, day by day, newest first.
Dates are in Phoenix time. The `budget-view` branch was merged into `main` on December 17.

## December 30, 2026

These changes are on the `easier-editing` branch.

**A camera route before the presentation**
- **Each map can have its own opening.** In Edit map, click empty ground and find **Camera route** at the bottom of the panel. Move the map to a view, press **Add this view**, and go on to the next one.
- **The camera flies through your views when Presentation opens,** and ends on the whole map. It also plays when the page opens and when you pick another map there. Set how long it takes, from 3 to 60 seconds.
- **Skip,** Esc or a click on the map ends it. The play icon at the bottom right plays it again.
- **It's saved with the map,** also in the map file. It looks the same in both looks and on every screen size.

**The page on GitHub is quicker to edit**
- **Why it was slower there:** only a page on the web reads the settings file, `config.json`, and that turns on Realistic 3D and everything that moves. `index.html` opened from a folder starts in the Current look with nothing moving.
- **Everything that moves waits while you drag.** Cars, people and cranes stand still from the moment you move a building or turn the map until you let go.
- **Cars step less often on a slow computer** outside Presentation, so the mouse gets most of its time.
- **Driving cars no longer slow the page.** On a small map like Main campus, every step of every car had all shadows of the map worked out again, about 25 times a second. A laptop had little time left for your mouse then, so a dragged building lagged and jumped. Cars have a soft dark patch under them now, and the shadows are worked out again only when something else changes.
- **On a slower computer the picture gets a little coarser by itself,** instead of the page getting slow. On a quick one it stays as sharp as the screen.
- **More than one tab with the map** no longer costs anything: a tab nobody looks at takes over changes only when you go back to it.

**Nothing snaps any more**
- **An object goes only where you drag it.** The steps (**Snap to grid**) and the pull into line with what is close by are gone, for buildings, roads, plants, areas and resizing. Your browser may have remembered one of them from an older version, so that big jumps came back every time. What it remembered no longer counts.
- **Lining up is yours to ask for.** Shift-click several objects, and the buttons to line them up are in the panel as before.
- **A drag starts a little sooner,** and it keeps up on a slow computer or a remote screen.
- **Dragging works on screens that never report a pressed mouse button,** as some remote screens do. Before, every drag ended there at once.

**Buildings that went to a corner of the map**
- **A click in Edit map leaves the building where it is, also when the browser gets one wrong mouse position.** Before, a single wrong position during a click sent the building toward the lower right edge of the map. A sudden leap now has to be borne out by the next position.
- **Edit map opens with the map standing still.** Before, the panel and the view took most of a second to settle: the map slid to the right and down under the mouse, from Presentation a little and from Tracking by up to 280 pixels in a wide window. Another map you pick is there at once, too.
- **Let go where you pressed, and nothing has moved.**
- **On a slow page** a building no longer falls behind when you start a quick drag.
- **Copy what the mouse did** is under the round question mark at the bottom right in Edit map. If something still moves by itself, it copies the last mouse positions, so the cause can be found. Nothing is sent anywhere.

## December 29, 2026

These changes are on the `easier-editing` branch.

**A calmer page**
- **One slim bar at the top.** The page's title, **Campus IT Readiness**, stays at the left, on a phone too. The name of the map is beside it, and a click on it opens the list of maps. That list takes the place of the row of map tabs.
- **Icons in place of words.** Point at an icon and its name shows. On a phone, press and hold it. The keyboard shows the names too, and every icon has its name for screen readers.
- **Explanations wait behind a round question mark** beside the thing they explain, so the panels show your data first.
- **Quieter colors.** White, light gray and thin lines. Strong color is left for progress, the map and what needs your attention.
- **Around the map:** zoom, the hand, the compass and the views are one strip at the bottom right. Tools, undo and the toolbar beside a picked object have the same look.
- **The panel's Delete button is gone** for objects on the map. Delete is in the toolbar beside the object, or press the Delete key.
- **The new controls match.** A road's height, and a car's Follow and area, have the same icons and question marks.
- **On a phone** the screens are in a bar at the bottom, and the map in Presentation fills the space between the two bars. The Tracking panel now uses the whole width.
- Nothing was taken away, and your maps stay as they are. Both guides have new pictures.

**Buildings that jumped**
- **Tracking:** a click on a building brings it straight to the middle of the map. Before, it swept past the middle to the far side first and then came back, on Fab 21 by up to a third of the map area. The biggest buildings on Fab 21 now fit whole, too.
- **Editing:** a dragged building moves with the mouse, on big maps too. Only the building, its name and its sky bridges are drawn again while you drag, not the whole page. The numbers in the panel follow as soon as you hold still or let go.
- **Realistic 3D:** when you go from Tracking to editing, the picture fits the wider map area at once. Before, it could stay stretched until the next click, and then everything jumped to its place.

**Road heights**
- **Each end of a road can have its own height.** Pick a road and look under **Height above the ground**. The road slopes evenly between its two ends, and cars drive up and down it. The ground stays flat.
- **Roads pass over each other or join by their height.** With 2.5 m or more between them, one passes over the other. Closer than that, they meet and join.
- **Slopes come by themselves.** A road without a height that runs into a raised one ramps up to it. Change the end of a raised road, and the raised road that goes on from there changes along.
- **Realistic 3D** shows the slopes, the sides of a raised road and the open space under its bridges. In the Current look, the picked road shows the height at both its ends.
- **Fab 21:** the 303 now rises to 7 m where it passes over 43rd and 51st Avenue, and slopes down again. The bridges' real heights aren't public, so this is an estimate: Arizona asks for 16.5 feet (5 m) of room under a highway bridge, and about 2 m is the bridge itself. You can change it. See [the road check](docs/roads-check.md#heights).
- **Import from OpenStreetMap** gives a bridge over another road 7 m in the same way.
- Your older maps open as before: a bridge without heights looks the way it did.

**Cars**
- **Keep a car in an area.** Pick a car, press **Keep it in an area** and drag a box around some roads. The car stays on the roads in the box and turns round at its edge. On a one-way road it comes in again at another side. **Let it drive everywhere** takes the box away.
- The area is saved with the map, goes along in a map file, and Undo works on it. A box with no road in it tells you so and changes nothing.
- **Follow** keeps the picked car in the middle of the map while it drives. You can turn and zoom as always. **Stop**, or moving the map by hand, ends it. The map keeps up with fast cars too.
- **Finding a car is easier.** A click on a moving car picks it, and a ring shows where the picked car is, also from far away.
- Cars no longer cut across very sharp corners.

**Lanes**
- **Lanes end one at a time.** Where a road gets fewer lanes, the others run straight on, and only the outside lane narrows until it is gone. New lanes begin the same way. It takes about 50 m for each lane, where the roads leave room for it, and the lane lines stay painted all the way.
- **Slip roads:** the outside lane of the 303 runs on into the exit, and a lane from an entrance joins beside the others.
- **Cars keep their lane.** Only a car in a lane that ends moves over, into the lane next to it. Before, it could swing across to the far lane.
- **Roads that split:** where a two-way road becomes two one-way roads, each half runs on into its own road.
- All of this is worked out while the map is drawn, in both looks. It adds no road objects, and it follows when you move or resize a road.

## December 28, 2026

These changes are on the `easier-editing` branch.

**Roads and cars**
- **Roads join smoothly.** Corners are rounded, bends flow from one piece into the next, and lanes that end narrow gradually. Where roads meet there are no more seams, gaps or edges across the road. This goes for every map, in both looks.
- **Cars drive all the way through.** They follow the bend of the road, slow down for sharp turns, and never stop, jump sideways or go against a one-way road. At a dead end they turn around.
- **Fab 21 has its real directions and lanes.** The 303, both frontage roads, 43rd and 51st Avenue, Dove Valley Road and the gates were compared with Google Maps and OpenStreetMap. One-way roads have arrows on them, and the roundabout by the main building is a real one.
- **No more roads that stop short.** On Fab 21, the roads in both parking lots join at their ends, and the driveway to Gown Building A reaches the building. On the Satellite campus, two short stubs past a crossing are gone. The six Fab 21 roads that still end are real ends.
- **Bridges.** On Fab 21 and the Satellite campus the highway passes over the streets, and cars go under it.
- Fab 21 now has 15 cars on it.
- Your own saved copy gets the new roads too. Roads you changed, added or removed stay the way you left them.
- Realistic 3D shows the lane lines and arrows on roads. They were hidden before. It also has less to work out while cars drive on a big map.

**Import from OpenStreetMap**
- An imported map now keeps one-way directions, the number of lanes each way, bridges and roundabouts.
- Roads in a parking lot no longer stop short: the aisles that join their ends come along.

**Fixed after a check of the whole page**
- **PO upload:** a column that isn't in the file leaves what is on the map (before, Paid went to $0). A PO with a typing mistake in its row is never removed. One PO number split over two buildings keeps both. Columns such as "Unpaid" and "Paid date" are no longer read as Paid, and minus amounts and Excel's "$ -" are read right. A stray quote mark no longer swallows the rows after it.
- **Number boxes** show what you type. Before, typing 90 for a bend could give 150.
- **Name boxes** can be emptied while you type a new name.
- **Opening several files at once** keeps all of them, and a file that can't be opened no longer stops the others.
- **A backup** brings back your sets and your own templates too.
- A team member who looks in as Admin and switches back keeps their unsent work in the file for the admin.
- Opening another map in one tab no longer clears Undo in your other tab.
- A group moved, pasted or placed at the edge of the map keeps its shape. Making the map smaller also brings cars and people inside.
- A milestone stays reached when its construction step is removed. Money parts of $0 are never late. "Last update" shows the day where you are.

**Moving objects**
- **Objects are easier to move.** A dragged object stays exactly under the pointer and moves smoothly, however big it is. Before, it could run ahead of the pointer, or go in jumps.
- **Objects no longer pull into line with each other.** To have that, click empty ground and tick **Pull objects into line with what is close by** under **Lining things up**. Even then they look only at what is right beside them.
- They move in steps of 0.1 m instead of 5 m. You can change the step in the same place. Arrow keys move the picked object by 0.5 m, or 5 m with Shift.
- With the pull or a bigger step on, hold **Alt** (**Option** on a Mac) while you drag or resize to place something freely.
- Your browser remembers the step, and whether the pull is on.
- Inside buildings, things also line up only with what is close by.
- **A click never moves an object.** Before, a click with a slightly moving mouse could nudge the building you clicked. Now it moves only once you drag it a little further.
- A corner no longer jumps to the pointer when you start to resize. Very small objects show no corners, so you can move them. Zoom in to resize them.
- Going from Tracking to Edit map shows the whole map at the right size again.

## December 24, 2026

These changes are on the `easier-editing` branch.

**Inside buildings**
- Every building can be opened, floor by floor. Pick **Inside buildings** at the top, or **Open the inside** on a building.
- The operation team draws on a flat plan in metres: rooms, doors, rack rows, aisles, power, cooling, cable trays, Wi-Fi points, furniture, tools and labels. Admins can too. Everyone else can look.
- **3D** shows the same floor from the side, and you can turn it.
- A row of racks is one object. Drag its end to add racks. It names and numbers them.
- Copy a floor to another one, or copy and paste between floors and buildings.
- The operation team saves its work as a file, like the other teams. The admin sees the changes floor by floor and picks what goes in.
- Resizing, turning, mirroring, copying or deleting a building on the campus map takes its inside into account.
- The demo map has made-up insides for five buildings: Data Center, Fab 1, Central Utility Plant, Main Admin Building and Warehouse.
- A page from before this change drops the insides when it saves a map, so everyone should move to the new page together.
- A map your browser saved before this change has no insides yet, the demo map included. Your own changes to it are all still there.
- **Drew something on the separate `interior-maps` page?** There, set **Working as** to Admin and pick **Files > Save this map as a file**. Here, as Admin, pick **Files > Open files** and choose it. **Keep both** leaves the map you already have as it is.
- The mode buttons at the top are a little closer together, so they still fit on one line.

**Easier editing**
- Click an object and its settings are at the top of the panel. Click empty ground for the map's own settings.
- Drag a corner to resize an object, an end to make a road longer or turn it, and the round blue handle to turn the rest. The size shows in metres while you drag.
- The tools are on the left of the map, with names. Pick one, then click where the object goes. Hold Shift to add several. The search box finds an object by name.
- A small toolbar beside the picked object has Duplicate, Turn, Lock and Delete.
- **Lock** one object, or a whole kind under **View and layers**, so it can't be dragged by accident.
- **View and layers** holds the view, labels, look, traffic and parking switches in one place.
- The top right shows when your work was last saved, and the page warns you when it can't save.

**Who does what**
- **Working as** at the top right picks Viewer, a team or Admin. Your browser remembers it. If you edited here before, pick **Admin** once.
- Viewers look at everything, Tracking included, but can't change it. The security team also edits traffic, closures, signs and parking, and the other teams edit their own part. Admins do everything.
- This guides people. It isn't a lock, because the page has no sign-in.

**Budget, construction and operation teams**
- **Budget team** changes phases, tranches, purchase requests and purchase orders. **Construction team** ticks steps and changes milestones and blocked flags. **Operation team** draws the inside of buildings.
- Each team saves its own work as one file for the admin. The file holds only that team's part.
- The admin sees every change before it goes in, such as an amount before and after or which steps were ticked, and picks what to use. Ticks from two people are added up.
- **Purchase requests** are new. They have their own tag and total, and don't count as used, so the execution rate stays used ÷ received. Change a request's type to Order once it's ordered.
- The PO list upload has a new **Type** column, PR or PO. Your older files still work, and rows without it are orders.

**Files**
- **Files** saves a map, opens one, and backs up everything.
- The security team saves only its traffic and parking work. If the admin changed the same item, the admin chooses.

**Suggest objects and vote**
- Anyone can suggest a new object in **Suggestions**. It waits in a queue, with a dashed outline on the map, until an admin accepts or declines it.
- Other people vote on whether it is really there. The most confirmed come first for the admin. Votes never add anything by themselves.
- Suggestions and votes travel as files. The admin can open many at once: votes add up, and the same file twice counts once.

**Fixed**
- With the page opened from a file on disk, Chrome sometimes lost the last change when the page was reloaded soon after. The page now keeps a second copy.
- Pressing Delete in Templates no longer removes a building from the map.
- Typing a new map size no longer squeezes the objects together. It is used when you press Enter or leave the box.
- An edit made just before you close the page is saved.
- Saved traffic versions now include cones, lane closures and times of day.
- A lane closure whose road is gone says so.
- Reloading twice quickly no longer opens a different map.
- A building copied to another map no longer keeps the first map's budget phase.
- With the page open in two tabs, a change in one shows in the other.

**Website**
- GitHub Pages can now show every branch, each at its own address, with a front page that lists the newest first. A push to any branch updates it.
- Each version keeps its own saved maps in your browser, so trying one never changes another.

**Guides**
- [Every feature, for admins](docs/guide.md) and [for everyone else](docs/guide-for-everyone.md), with pictures.

## December 23, 2026

**Source split into small files**
- The code behind the map is now in `src/`, in about 100 files by feature, instead of one 9,600-line file. `src/README.md` says what is where.
- Nothing changes on the page: `index.html` is built from these files, comes out exactly the same as before, and is still one file you can open anywhere.
- You can keep designing in the canvas. Changes made there are sorted into the right files.

**Bigger solar panels**
- Solar parking has a new **Solar panels** box in Edit: **Panel size** makes each panel bigger or smaller, from 1 m up to one panel that covers the whole lot, and **Gap between panels** sets the space between them.
- The lot keeps its size, and the box says how many panels fit. Making the lot bigger still adds more panels, now at the size you chose.
- **Default panels** goes back to the original 5.6 m panels. Solar parking you don't change looks the same as before. It works in both looks, is saved with the map, and undo covers it.

**Gravel, asphalt or grass ground**
- Edit has a new **Ground** tab, where you decide which parts of the ground are gravel, asphalt or grass. Pick one, then drag a rectangle on the map, or click the corners one by one for any other shape.
- Ground always lies under everything else: roads, parking lots, buildings and plants stay on top, and drawing ground never moves them.
- Click an area to change what it is made of, drag it to move it, drag its corners to reshape it, or delete it. Where two areas overlap, **Show on top** decides which one you see.
- **Rest of the map** sets the ground everywhere else. Default keeps the background you had before.
- It works in both looks and on phones, is saved with each map (and in its .json file), and undo covers it. **Ground area** is also in Add to map, under Site.
- The Construction templates tab in Edit is now called **Templates**, to make room.

**Walkway on one side of a median**
- When a median has a walkway, a new **Walkway position** choice puts it along one side or in the middle (the default). The buttons name the sides, such as North side / Middle / South side, or Outer / Inner on a curved road.
- It works for medians on straight roads, on curved roads and the Road median object, in both looks and on phones. In Realistic 3D the desert plants move to the open side. Undo covers it.

**Zoom to the cursor, a window, or objects, like AutoCAD**
- The scroll wheel (or a trackpad pinch) now zooms toward whatever is under the cursor, buildings included. That spot stays under the cursor.
- The **+** and **−** buttons zoom on the middle of the selected objects and bring it to the middle of the map. With nothing selected they zoom on the middle of the view.
- **Z, Enter, W, Enter**, then draw a box: zooms to that window. Drag it, or click two opposite corners, starting from any corner.
- **Z, Enter, O, Enter**: zooms to the selected objects. With nothing selected, pick objects in Edit mode and press Enter; in the other modes, click one object.
- **Z, Enter, E, Enter** shows the whole map again. Space works as Enter, and Esc cancels. A small card on the map shows the next step.
- You can now zoom in close anywhere on large maps such as Fab 21.
- When you are zoomed in, rotating turns around what you are looking at instead of the middle of the map.
- In Realistic 3D, clicks and labels now line up with the picture at every zoom level.

**Desert medians in Realistic 3D**
- Road medians in Realistic 3D are now covered in small landscaping rocks instead of grass, with small desert plants (creosote, brittlebush, agave, barrel cactus, desert spoon, red yucca, prickly pear) scattered along them.
- This covers the medians on straight roads, on curved roads, and the Road median object. Where a median has a walkway, the plants stay off the path.
- The plants are placed the same way every time the map is drawn or reopened. They are part of the median, so they can't be moved one by one.
- The Current look is unchanged.

## December 22, 2026

**Single-row parking lots**
- The Parking lines box has a new **Single row of stalls** switch, for a lot with stalls along one side and the driving lane beside them. **Row on the other side** moves the row across. Undo covers both.
- It works in both looks, with angled stalls too, and in Realistic 3D the parked cars use only that row.
- Demo: the contractor lot at the south-east corner of the Main campus is now a single row.

**Road direction arrows while editing**
- Select a road or curved road in Edit mode and arrows appear on every lane, showing which way it drives. Blue arrows are the first side in the Lanes box and orange arrows the second, and the Lanes box shows the same colours next to each side's name. One-way roads show only the side that has lanes.
- The arrows show in both looks and go away when the road is no longer selected.

**Walkway width on medians**
- When a median has a walkway, a new **Walkway width (m)** box sets how wide the path is. It works on straight roads, curved roads and the Road median object, in both looks and on phones. Undo covers it.
- Demo: the wide road west of the roundabout on the Main campus has a wider walkway.

**Parking lot lines**
- Select a parking lot in Edit mode to see the new **Parking lines** box: stall width, stall length, line thickness, and line angle (90 = straight in, down to 30 for angled parking). **Default lines** puts them back.
- Angled stalls slant in opposite directions on the two sides of the aisle, like a real one-way lot. In Realistic 3D the parked cars follow the stalls.
- The Current look now draws parking stalls 2.6 m wide, the same as Realistic 3D (they were wider before).
- Demo: the visitor lot just south of the Main Admin Building on the Main campus has angled stalls.

**Plants and trees stay on top of roads**
- Plants, cactus and trees now sit above roads, curves, roundabouts, medians, walkways, parking lots, yards and ponds, so they are no longer covered and you can click and drag them, also when looking straight down. Before, a click there picked the road.
- In Realistic 3D, small plants on a roundabout island or a median stand on it instead of sinking into it.

**Curved roads get lanes and medians**
- A curved road now has the same Lanes box as a straight road: lanes on each side (Outer and Inner side of the bend), one-way (0 lanes on a side), a median with an adjustable width, and a walkway on the median.
- Lane lines, the median and the walkway follow the bend in the Current look, in Realistic 3D and on phones. Cars keep to their lanes on the bend.
- Demo: the half-circle road on the west edge of the Satellite campus has 1 lane outside, 2 inside, and a median with a walkway.

**Walkway on a road median**
- A Road median (Add to map) has a new switch, **Walkway on the median**, which puts a paved path along its middle. Undo covers it.
- Demo: a median with a walkway on the south part of the north–south road on the Main campus.
- To see the new demos on a map you already opened, use Reset to sample data in Edit mode.

**Logo picker shows everywhere**
- **From logo folder** (Edit, select a building, Logos) now also shows in the design and when `index.html` is opened straight from disk. Before, it was hidden unless the page was opened from a web server.
- From a web server it still reads the `demologo` folder live. Opened from disk, it offers the folder's pictures as they were when the page was last built. The design offers the two sample logos.

## December 20, 2026

**Fab 21 map cropped and lighter**
- The Fab 21 map now covers only the area inside Dove Valley Road, 43rd Avenue, 51st Avenue and the 303 Loop (about 2.1 × 2.0 km), with those four roads at its edges. I-17 and the gas plants to the west are left out.
- Its roads are simpler: a road that OpenStreetMap splits into many pieces becomes one long piece, curves use fewer pieces, and crosswalks are left out. The map went from about 1,900 pieces to about 580. Every parking lot is kept as it is.
- The new map replaces the old Fab 21 tab by itself, even if you have saved edits.
- The Current look shows big maps with natural depth now (like Realistic 3D), instead of squeezing the far side into a thin strip.
- Imports from OpenStreetMap use the same simpler roads.
- The design's own change (animation off by default) is kept.

## December 19, 2026

**Design opens again on iPhone and iPad; Fab 21 in the Current look on phones**
- On a phone or tablet the app now always starts on a small map in the Current look. Realistic 3D starts only when you tap it.
- Big maps (over 1 km a side, like Fab 21) ask first on a phone or tablet, in a window in the middle of the screen, then open in whichever look you chose.
- On a phone or tablet, a big map in the Current look draws its roads, walkways, parking lots and yards as one picture instead of about 1,900 separate pieces, which is what crashed the iPhone. Zoomed far in they look a little softer than on a computer. In Edit mode they can still be picked and moved.
- If a start ever doesn't finish (the page crashed), the next start opens a small map in the Current look and says which map didn't open.
- In Edit mode on big maps, the Realistic 3D grid is left off (it made one huge layer).

**Fab 21 map redone, curved roads, big maps**
- The Fab 21 demo map now covers the whole area in your screenshot, about 4.7 × 2.6 km: from the gas plants west of 51st Avenue to I-17, and from Dove Valley Road to the 303 Loop. It has 60 buildings, including AP1 and both gown buildings, the Avery substation, the freeways and their ramps. Its tab is **Fab 21 (OpenStreetMap)**; the earlier, smaller **Fab 21 area** tab can be deleted.
- Imports now draw bends in roads as smooth curves instead of short straight pieces. Very wide bends, such as the freeway, stay as long straight pieces.
- Maps can now be up to 5,000 m on a side.
- The Current look no longer breaks on large maps. Their starting view showed only a sliver of the map, because the far side came past the camera; the whole map now fits.

**Import a campus from OpenStreetMap**
- In **Edit**, under **This map**, the new **Import from OpenStreetMap** button builds buildings, roads, walkways and parking lots at their real size from OpenStreetMap, the free world map made by volunteers.
- Paste a link from openstreetmap.org or Google Maps (or type latitude, longitude), set the width and depth in metres, pick what to bring in, and press **Get OpenStreetMap data**. It shows how many objects it found before you press **Import**. If OpenStreetMap can't be reached, download the area from openstreetmap.org (Export) and use **Use a file** instead.
- It can make **a new map** or **add to this map** (nothing already there is removed). Undo takes an import back in one step.
- Buildings get their OpenStreetMap name, number of floors when it is known, and a type (office, warehouse, utility and so on). Buildings under construction are marked under construction. L- and U-shaped buildings become a main block plus wings. Buildings at an angle to the rest keep their real size but are drawn square to the map. Roads get their real width, walkways include sidewalks and crossings, and parking lots are drawn as paved lots.
- **Keep buildings square to the map** turns the map so most buildings line up with it, when the campus is built at an angle to north. The compass then still points to true north, and pressing it turns the view to face north.
- A map with imported data shows "Map data © OpenStreetMap contributors" at the bottom left, as OpenStreetMap's license asks.
- Maps could be up to 2,000 m on a side (was 1,111 m), and you can zoom out further to see a whole large campus.
- New demo map **Fab 21 area (OpenStreetMap)**: 1,300 × 1,700 m around the location you sent, imported with this tool (45 buildings, 65 parking lots, roads and walkways). It is also built into the design, so its tab appears there too, once, even with saved edits. The four big fab buildings were set to the Fab type by hand, since OpenStreetMap only tags them as industrial.

**Cones and barricades for route changes**
- Turn on **Traffic** and open its Edit panel to find two new tools. **Cone line** lets you tap points to draw a row of cones; set the spacing in metres. **Close a lane** lets you tap a lane on a straight road; it adds a cone taper (up to 30 m long), a line of cones along the closed lane and a barricade facing traffic, with a shaded area marking the closed part. Set how long the closure is in metres.
- Each closure can be tied to times of day (the same chips as routes), so it only shows when that time is picked. No time picked means all day.
- Cones (0.45 m wide, 0.75 m tall) and barricades (2.4 m wide) are drawn at real size, so zoom in to see them. From far away the orange area and line show where they are. You can now zoom in twice as far as before.
- Main campus has two demo closures: the outer eastbound lane on the main east–west road closed during the day for trenching, and a cone line splitting the east road for evening departure. If you have saved edits, they are added once to your Main campus map.
- Closures are listed under **Cones and barricades** in the Traffic panel, where you can rename, change or delete them. Undo and redo work for them. They aren't saved in traffic versions yet.

**iPad: controls no longer overlap**
- On iPad and other short screens, the zoom, undo/redo and pointer buttons at the bottom right are now laid out in compact rows, so they no longer cover the switches on the right.
- Typing in a box and then clicking something else are now two separate undo steps.

**True scale: sizes in metres and a scale bar**
- The map was already drawn to scale: 3.6 map units are 1 metre (a 2-lane road is about 8 m wide, a floor about 4 m tall, a parked car 4.4 m long). Nothing on your maps had to be resized.
- The Edit panel now shows every length in metres: position, building width and depth, road length and width, lane width, median width, roundabout and curve sizes, car and walker paths, sky bridges and the map size. Type metres; they are saved in map units, so exported files stay as before.
- Snap to grid now offers 1, 2.5, 5, 10 and 25 m (5 m by default). The ground grid shows 10 m squares outside Edit.
- A scale bar at the bottom left shows how long 1, 2, 5, 10, 20, 50, 100 m… looks at the middle of the view. Things farther back look smaller.
- Plants are now drawn at their real height (a palo verde about 6 m, a saguaro about 8 m, a creosote bush about 2 m, brittlebush about 1 m), so shrubs and small cacti are much smaller than before. Each plant's own Size setting still applies on top.
- Moving cars in the Current look are now 4.6 × 1.9 m, the same as in Realistic 3D.

**Paste lands where you tap on iPhone and iPad**
- Copies picked with Paste went to the top-left corner on iPhone and iPad (Safari gives a wrong tap position on the turned map). The map now works out the spot itself, so copies land where you tap or click in every browser and both looks. Drawing traffic routes uses the same fix.
- On a phone or tablet, use the Copy and Paste buttons under Selected in Edit.

## December 18, 2026 (evening)

**Lanes and medians on roads**
- Select a straight road in Edit (Map layout) to see a new **Lanes** box. Each side of the road has its own lane count, from 0 to 6, so a road can have 2 lanes one way and 1 the other. The sides are named by compass (for example North side, Westbound).
- Setting a side to 0 makes the road one-way. Moving cars follow that, and they now drive in their own lane on wider roads.
- **Median in the middle** adds a raised grass median between the two sides. **Walkway on the median** puts a paved path on it. **Median width** has a box and a slider.
- Lanes keep their width, so adding a lane or a median makes the road wider. Roads with one lane each way and no median look the same as before; a road with other lanes gets a double yellow centre line. Both looks (Current and Realistic 3D) show it.

**Traffic routes by time of day**
- In Edit > Traffic, a new **Times of day** list sets periods such as Morning arrival 6:00–9:00 AM or Night 7:00 PM–6:00 AM (a period can run past midnight).
- Open a route (Edit) and pick the times it is used. A route with no time picked is used all day.
- On the map's Traffic card, **Time of day** starts on **Now**, which shows the routes for the viewer's own clock. Viewers can switch to any other time or to All times of day. The card says how many routes run at other times.

**Parking layer**
- New **Parking** switch beside Traffic, and a new **Edit > Parking** tab.
- **Who parks here**: groups such as Staff, Visitors, Contractors and Accessible, each with its own colour.
- Draw **parking zones** (click the corners), **no-parking zones** (red stripes, for example a fire lane) and **parking routes** (the way a group drives to its parking). Each has a name and a note, and corners can be dragged.
- On the map's Parking card, **Show parking for** picks one group: its zones are listed ("Visitors park at…"), its route stays, and other groups fade. Each group and the no-parking zones can be switched off.

**Demo map**
- Main campus now shows all of this: the main road has 2 + 2 lanes with a median and walkway west of the roundabout and 1 + 2 lanes east of it, the north road is one-way, there are 5 timed traffic routes and a parking layer with 4 groups, 4 parking zones, 3 no-parking zones and 4 parking routes. Two parking lots were added.
- If your browser already has saved edits, choose **Reset** in Edit to see the new demo.
- Every change in Edit, including lanes, times of day and parking, can be undone.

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
