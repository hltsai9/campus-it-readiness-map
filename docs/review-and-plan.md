# Review of `main` and plan for easier editing

December 24, 2026. The review covers `main` as of commit `751a79c`. **The plan is built on this branch.** What came out differently is under [What changed from the plan](#what-changed-from-the-plan).

To use the page, see the guides: [every feature, for admins](guide.md) and [for everyone else](guide-for-everyone.md).

- [What changed from the plan](#what-changed-from-the-plan)
- [What makes editing hard today](#what-makes-editing-hard-today)
- [Bugs found](#bugs-found)
- [Plan: easier editing for admins](#plan-easier-editing-for-admins)
- [Plan: who can do what](#plan-who-can-do-what)
- [Suggested objects and votes](#suggested-objects-and-votes)
- [Budget, construction and operation teams](#budget-construction-and-operation-teams)
- [How work gets from security to the admin and back](#how-work-gets-from-security-to-the-admin-and-back)
- [What the roles don't do](#what-the-roles-dont-do)
- [The guides](#the-guides)
- [How it is tested](#how-it-is-tested)
- [Joining this branch with main and the design canvas](#joining-this-branch-with-main-and-the-design-canvas)
- [Every feature on main](#every-feature-on-main)

## What changed from the plan

- **Three more teams.** You added a budget team, a construction team and an operation team after the plan. See [Budget, construction and operation teams](#budget-construction-and-operation-teams). This replaces the plan's line that keeps construction steps and budget with admins only.
- **Everyone can see Tracking, and only admins can change it.** The plan's table said so, but the security mock-up had no Tracking button. The page, the guides and this plan now agree.
- **Everyone can suggest new objects and vote.** This was added after the plan. See [Suggested objects and votes](#suggested-objects-and-votes).
- **One map file for everyone.** There is no separate file for security. The admin saves the map once, and viewers and security open the same file.
- **Roads turn by dragging an end,** so they have no round handle. Parking lots, ponds, yards and curves do.
- **Two open tabs stay in step** instead of showing a warning.

## What makes editing hard today

![Edit mode today, with Fab 1 picked](pictures/edit-building-selected.webp)

1. **The settings of what you clicked are far down the panel.** In this picture Fab 1 is picked, but nothing about it is on the screen. Its settings come after the map's name, the whole Add to map list and the snap settings, behind 52 buttons.
2. **Objects can't be resized or turned on the map.** You can drag them to move them. For size and angle you type numbers in the panel.
3. **New objects land in the middle of the view.** You then have to find and drag them to where you wanted them.
4. **Everything can be moved all the time.** There is no way to lock roads or buildings while you work on something else, so it is easy to drag the wrong thing.
5. **The tool icons have no names** until you turn on Show names, and there are 33 of them in six groups.
6. **Nothing says whether your work is saved.** It saves in the browser by itself, but the page doesn't show it, and doesn't say so when it fails.
7. **Moving a map to another computer means copying and pasting text.** Import and Export work on all maps at once. Downloading one map is in a different place, under Display.
8. **On a phone, cards cover each other** at the top of the map in Edit, and the Display button covers part of the mode buttons.
9. **Traffic, parking and map editing share one Edit mode,** so anyone who draws a route can also move a building.

## Bugs found

Each one was reproduced on the built page.

| | What happens | Effect |
| --- | --- | --- |
| 1 | With a building picked, open **Templates** and press Delete on the map: the building is removed, although the panel shows templates. | Lost work, though Undo brings it back |
| 2 | Type a new map width or depth: the page uses each digit as you type. Typing 500 starts with a 5, so the map shrinks to its smallest size (111 m) and every object beyond that is pushed back to that line. The map then grows to 500 m, but the objects stay squeezed. | The layout is squeezed, though Undo brings it back |
| 3 | If the browser can't save (storage full or blocked), nothing tells you. | Work is lost when the page closes |
| 4 | Edits are saved a moment later (0.3 seconds, longer when the page is busy). Closing or reloading right after an edit loses it. | The last edit is lost |
| 5 | **Save version** in Traffic leaves out cones, barricades and lane closures, and so does comparing or restoring a version. | History is incomplete. The release notes already say so |
| 6 | Delete a road that has a closed lane on it: the closure stays in the Traffic list, but nothing shows on the map. | A closure nobody can see |
| 7 | Reload the page twice within a few seconds: it opens a different map and says the first one “did not finish opening”. | Confusing, and a false warning |
| 8 | Copy a building to another map: it keeps the budget phase of the first map until the page is reloaded. | Wrong phase on the copy |

Also seen, by reading the code: with the page open in two tabs of the same browser, the tab that saves last replaces the other one's work.

## Plan: easier editing for admins

![Mock-up of the admin screen](pictures/mockup-admin.webp)

*Mock-up: the map is real, the tools on top are a drawing.*

1. **Click an object and its settings are at the top of the panel,** and only its settings. Click empty ground to see the map's own settings.
2. **Handles on the map:** drag a corner to resize, with the size in metres beside it. Roads, walkways and fences have a handle at each end, which also turns them. Parking lots, ponds and yards get a round handle to turn them. Buildings turn a quarter at a time, as today. Typing exact numbers stays.
3. **A small toolbar beside the picked object:** Duplicate, Turn, Lock, Delete.
4. **Tools on the left, with names.** Pick one, then click where the object goes. Search finds an object by name.
5. **Lock** an object, or a whole kind such as all roads, so it can't be dragged by accident.
6. **"Saved" with the time,** always in view, and a clear warning when the browser can't save.
7. **One Files window:** open a file, save a map file, import from OpenStreetMap, back up everything.
8. **One View and layers button** in place of the stack of cards at the top right. This also clears the overlap on phones.
9. **The eight bugs above are fixed,** and two open tabs stay in step.

Everything there is today stays: both looks, the shortcuts, the zoom commands, sets, undo, and maps saved before this change. It stays one `index.html` you open from disk with nothing to install.

## Plan: who can do what

![Mock-up of the security screen](pictures/mockup-security.webp)

*Mock-up: the map is real, the tools on top are a drawing.*

| | Admin | Security team | Everyone else |
| --- | --- | --- | --- |
| Look at the map, layers, progress (Tracking) and budget | Yes | Yes | Yes |
| Suggest a new object, and vote | Yes | Yes | Yes |
| Accept or decline a suggestion | Yes | No | No |
| Change the map: buildings, roads, plants, ground, sets | Yes | No | No |
| Traffic routes, times of day, versions | Yes | Yes | No |
| Road closed and Detour signs, cones, lane closures | Yes | Yes | No |
| Parking zones and parking routes | Yes | Yes | No |
| Construction steps, budget, purchase orders, templates | Yes | No | No. Later given to the budget and construction teams |

What you asked for: map editing for admins, traffic and routes for security, and guides for people who aren't admins. The rest, which you agreed to with the plan:

- **Closures and signs go to security.** The page already keeps them in the traffic layer, and a detour route needs its Road closed sign.
- **Parking goes to security.** Parking zones and parking routes are drawn over the map, like traffic, and never change it. The parking lots themselves are map objects, so they stay with admins.
- **Everyone else can look, suggest and vote, but not change the map.** That includes ticking construction steps, which anyone can do in Tracking on `main`.

The page opens for looking. **Working as** at the top right switches to Security team or Admin, and the browser remembers it. A link can set it too, such as `index.html?role=security`, so the security team can bookmark their own screen. On a web server, `config.json` can set the starting role.

## Suggested objects and votes

Anyone can add a new object as a suggestion. It waits in the admin's review queue, with a dashed outline on the map, and other people vote on whether it is really there.

- **Votes help, admins decide.** The most confirmed suggestions come first in the admin's list. A vote never adds anything by itself.
- **New objects only.** Moving or removing something stays with the admin.
- **By files, with no server.** People save one file with their suggestions and votes. The admin opens as many files at once as they like. Votes from different people add up, and the same file twice counts once. The admin's map file carries the queue, the votes so far and the decisions back to everyone.
- **One vote per browser, not per person.** Without a server or sign-in, the page can't stop someone from voting twice from two browsers, or check the name they type.

## Budget, construction and operation teams

What you asked for: a budget team that edits budget numbers and PR/PO, a construction team that edits milestones and progress, and an operation team that edits the inside of a building.

| | Changes | Your words, or my proposal |
| --- | --- | --- |
| **Budget team** | Tranche amounts, purchase requests, purchase orders | Yours |
| | Phases, their lead building, which buildings are in them, ticking a tranche as received | Proposal: the numbers hang on these |
| **Construction team** | Ticked steps, milestones | Yours |
| | Blocked flag and its note | Proposal: it is part of progress |
| **Operation team** | The inside of buildings, floor by floor: rooms, racks, power, cooling, cables, furniture | Yours, with the plan you said yes to. The outside walls and number of floors stay with admins. See [Inside buildings](guide.md#inside-buildings) |
| **Admin only** | The list of steps, templates, target dates | Proposal: steps and target dates decide when budget tranches are due, so they need one owner |

- **Purchase requests are new.** The page had one list with a "PO / PR number", and counted all of it as used. Now each entry is a request or an order. A request has its own tag and total and doesn't count as used, so the execution rate stays used ÷ received, with used meaning orders. Everything already in the list stays an order.
- **One kind of file, one review.** Every team saves one file with only its own part. The admin sees each change with its value before and after, and picks what goes in. It works like security's file, described next.
- **Ticks add up.** Two people can tick different steps of the same building, and both count.

## How work gets from security to the admin and back

The budget and construction teams work the same way, each with its own part of the map.

Each browser keeps its own copy, so the work travels as small files, by email, chat or a shared folder.

1. The admin picks **Files > Save this map as a file**. This saves the map with its current traffic and parking.
2. Security picks **Open the latest map from the admin**. If they have work of their own that isn't sent yet, the page keeps it and puts the new map underneath.
3. Security draws, then picks **Save my changes for the admin**. The file holds the traffic and parking layers, the name of the map they belong to, and the person's suggestions and votes. It never holds the map or its budget.
4. The admin opens that file. The page finds the right map and lists what is new, changed and removed, using the green, amber and red of today's version compare.
5. The admin accepts all of it or picks single items. The map itself is not touched. The layer as it was is saved as a version first, and Undo works.

If both changed the same route since the map was shared, the page shows both and the admin picks one. If the admin removed a road that a closure needs, the page says so instead of hiding the closure.

## What the roles don't do

**Roles here are a guide, not a lock.** A page that opens from disk has no server and no sign-in, so it can't check who someone is. Anyone can switch to Admin. That is why there is no password: it would sit in the page, where anyone could read it.

What the roles do is keep people out of tools they don't need, and prevent accidents. The real protection is that each person changes only their own copy, and nothing reaches the shared map until the admin accepts it.

A true lock needs a server with sign-in that holds the map and checks each change. The `rewrite-phase-1-2` branch has a server version with saving and a change log that could be a starting point. That would no longer be a page you just open.

## The guides

Two guides in `docs/`, with pictures of the real page:

- **`docs/guide.md`: every feature,** for admins.
- **`docs/guide-for-everyone.md`: for people who aren't admins.** One part for looking at the map, and one for the security team: drawing routes, closures and signs, parking, versions, and trading files with the admin.

The pictures come from a script, so they can be made again after a change. They show the demo maps only.

## How it is tested

`tests/browser.mjs` opens the page in Chrome on GitHub's machines each time this branch changes. It opens the page from a web server and from disk, in both looks, and checks:

- adding, dragging, locking, undo and reload
- what each role can and can't do
- the security team's file, with a clash
- the budget and construction teams' files, one after the other, and that each team can change only its own part
- suggestions and votes from several files, with the same file twice
- maps saved by the page on `main`, full storage, and two open tabs
- at phone and desktop size, that no button covers another

It can't try a real iPhone or iPad, Safari, or a real graphics card, so those stay untested.

## Joining this branch with main and the design canvas

`main` and the design canvas stay as they are. When you're happy with the branch:

1. Bring in anything new from `main`, and test again.
2. Merge the branch into `main`, through a pull request if you want to look at it first.
3. Publish the built design to the canvas, so that both match again.

Until then, changes made in the canvas or on `main` have to be brought into this branch. The longer the two run side by side, the more there is to join, mostly in the Edit panel files.

## Every feature on `main`

All of these are still there.

**Looking at the map**
- Presentation, Tracking and Edit modes; several maps as tabs
- Two looks, Current and Realistic 3D, with Daylight and Dusk
- Zoom to the cursor, zoom to a window or to objects (Z, then W, O or E), turn, move, top-down view, face north
- Scale bar in metres, compass, OpenStreetMap credit
- Labels as names or cards; Display settings: typeface, label size, building names, animation, cards on the left
- Moving cars that follow the roads, walking people, cranes on buildings under construction

**Progress and budget**
- Overview, Construction progress and Budget views; Needs attention list
- Construction steps by stage, milestones, target dates, blocked notes, links on steps, two halves of a building
- Comparing buildings; marking a building as not an IT building
- Budget phases with tranches, execution rate, purchase orders, Waiting to be paid
- Upload of a purchase order list, with a preview and a template
- Construction templates: stages, steps, links

**Editing the map**
- Buildings, sky bridges, logos on walls and roofs
- Roads, curved roads, roundabouts, lanes, one-way roads, medians, median walkways
- Walkways, fences, ponds, storage tanks, laydown yards
- Parking lots with stall size, line angle and single rows; solar parking with panel size and gap
- 17 kinds of trees, cacti, succulents and shrubs
- Moving cars and walking people
- Ground areas in gravel, asphalt or grass
- Picking one or several, box select, move, nudge with arrow keys, snap to grid and to other objects
- Copy, paste many at once, duplicate, line up, same size, space evenly, resize by percent, mirror, turn
- My sets: save a group of objects and place it again
- Undo and redo, 100 steps

**Traffic**
- Named, coloured routes with arrows; times of day; Road closed and Detour signs with notes
- Cone lines and lane closures at real size
- Versions with a note: view, compare, restore
- Showing or hiding single routes

**Parking layer**
- Groups with colours, parking zones, no-parking zones, parking routes; showing one group

**Maps and files**
- New, duplicate, rename and delete a map; map size; reset to sample data
- Import from OpenStreetMap, or from an OpenStreetMap file
- Export and import everything as text; download one map or one template as a file
- Demo maps, templates, logos and default settings from folders, on a web server
- A safe start after a crash, and a question before opening a very large map on a phone
