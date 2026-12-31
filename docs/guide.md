# Every feature, for admins

This covers the whole page. If you only look at the map, suggest objects or work on one of the teams, [the shorter guide](guide-for-everyone.md) has what you need. The pictures show the demo maps, with made-up names.

- [Start](#start)
- [Who can do what](#who-can-do-what)
- [Edit the map](#edit-the-map)
- [Traffic and parking](#traffic-and-parking)
- [Inside buildings](#inside-buildings)
- [Take in a team's work](#take-in-a-teams-work)
- [The review queue](#the-review-queue)
- [Files](#files)
- [Progress and budget](#progress-and-budget)
- [What people see](#what-people-see)
- [Shortcuts](#shortcuts)
- [On a web server](#on-a-web-server)
- [Limits](#limits)

## Start

Open `index.html`. The page opens for looking. Pick the person at the top right and choose **Admin**, and your browser remembers it.

Most buttons are icons. Point at one and its name shows. On a phone, press and hold it. A round question mark explains what is beside it. The guides call each button by that name. The page's title and the name of the map are at the top left; click the map's name to pick another map. These are the icons in the middle of the bar, in order. On a phone they are at the bottom of the screen:

| Mode | For |
| --- | --- |
| **Presentation** | Showing the map |
| **Tracking** | Progress, budget, purchase requests and orders |
| **Edit map** | Buildings, roads, plants, ground, templates |
| **Traffic and routes** | Routes, closures, signs, parking zones |
| **Inside buildings** | Rooms, racks, power and cooling on each floor of a building |
| **Suggestions** | What people say is missing. The number is how many wait for you |

Point at the tick at the top right to see when your work was last saved in this browser. If it can't be saved, it says **Not saved** there and a red note on the map tells you what to do.

## Who can do what

Everyone can look at the whole map, its progress and its budget, suggest a new object, and vote. On top of that:

| | Can also change |
| --- | --- |
| **Security team** | Traffic routes, closures, signs, times of day, parking |
| **Budget team** | Budget phases, tranches, purchase requests, purchase orders, and which phase a building is in |
| **Construction team** | Ticked steps, milestones, and what is blocked |
| **Operation team** | The inside of buildings: rooms, racks, power, cooling, cables, furniture |
| **Admin** | Everything: also the map, construction steps, templates and target dates, and what goes in from suggestions and teams |

A link can set the role: put `?role=security`, `budget`, `construction`, `operation`, `view` or `admin` at the end of the page's address, such as `?role=budget`.

**This is a guide, not a lock.** The page has no server and no sign-in, so it can't check who someone is, and anyone can pick Admin. What protects your map is that everyone changes only their own copy. Nothing reaches yours until you open their file and accept it.

## Edit the map

### Pick something and change it

Click an object. Its settings show at the top of the panel, and only its settings.

![A picked building, with handles and a toolbar](pictures/admin-picked.webp)

- **Drag it** to move it. It stays under the pointer and goes only where you take it: nothing pulls it into line.
- **Drag a corner** to resize it. The size in metres shows beside it.
- **Drag an end** of a road, walkway or fence to make it longer and turn it.
- **Drag the round blue handle** to turn a parking lot, solar parking, pond, yard or curved road.
- **The toolbar** beside it has Duplicate, Turn a quarter, Lock and Delete. **Copy** and **Save as a set** are at the bottom of the panel, and **Open the inside** is at the top.
- **Type exact numbers** in the panel for size, place and angle.

Buildings turn a quarter at a time. **Undo** and **Redo** are at the top left of the map, and go back 100 steps.

### Add something

Pick a group on the left, then the object, then click the map where it goes. Hold Shift to add several. Press Enter to put it in the middle of the view, or Esc to stop. The search box finds an object by name.

![Adding from the tools on the left](pictures/admin-add.webp)

| Group | What's in it |
| --- | --- |
| Buildings | Building, sky bridge (Shift-click two buildings first) |
| Roads | Road, curved road, roundabout, road median, walkway |
| Parking | Parking lot, solar parking |
| Plants | Trees, cacti, succulents, shrubs and flowers |
| Site | Laydown yard, storage tank, pond, metal fence |
| Moving | Cars and walking people |

What each object can do in its settings:

- **Building:** name, code, type, floors, logos on walls and roof, two halves with their own progress, state (built, construction, operation), construction template, "Not an IT building".
- **Road:** lanes each way, one-way, a median with a walkway in it. Roads that touch or cross join by themselves: corners are rounded, bends run smoothly into each other, and where a road gets fewer lanes only the outside lane narrows away while the others run straight on. A car in the lane that ends moves over by one lane. Cars follow the whole network and keep to one-way directions. A one-way road shows arrows.
- **Road heights:** under **Height above the ground**, give each end of a road its own height in metres. The road slopes evenly between them, and cars drive up and down it. The ground itself stays flat. Two roads that cross with 2.5 m or more between them pass over each other; closer than that, they join. A road without a height that runs into a raised one ramps up to it by itself. When you change an end where another raised road goes on, that road's end changes along. A roundabout always stays on the ground. The question mark beside it says how steep the road is. Realistic 3D shows the slopes and bridges; in the Current look, the picked road shows the height at both its ends.
- **Car:** speed, direction, colour. Under the colours are four icons. **Follow** keeps it in the middle of the map while it drives. **Keep it in an area** lets you drag a box around some roads: the car stays on the roads in the box and turns round at its edge. **Let it drive everywhere** takes the box away, and **Snap to nearest road** puts its start on a road. Click a moving car to pick it; a ring shows where it is.
- **Parking lot:** stall width and length, line thickness, line angle, one or two rows.
- **Solar parking:** panel size and gap.
- **Laydown yard:** gravel or not.
- **Sky bridge:** floor level and where along the wall. Two buildings can have several.

![A road and its lanes](pictures/admin-road.webp)

![The 303 passes over 43rd Avenue on the Fab 21 map](pictures/road-heights.webp)

![The two heights of a road, in the panel and on the map](pictures/admin-road-heights.webp)

![A car's area](pictures/admin-car-area.webp)

### Several at once

Shift-click objects, or drag a box over empty ground. From left to right picks what is fully inside, from right to left picks everything it touches. Then line them up, space them evenly, make them the same size, resize by percent, mirror or copy them.

![Several buildings picked](pictures/admin-several.webp)

- **Copy and paste** (Ctrl/Cmd+C, then V) asks where the last copy goes and how many you want.
- **Save as a set you can add again** keeps a group of objects. It is then under **My sets** on the left, for any map.

### Lock what shouldn't move

**Lock** in the toolbar locks one object. **View and layers** locks a whole kind, such as all roads, so you can work on the rest.

![Locking a whole kind](pictures/admin-locks.webp)

### Ground

**Ground** makes areas gravel, asphalt or grass. Drag a rectangle, or click the corners one by one. Ground always lies under everything else.

![Ground areas](pictures/admin-ground.webp)

### The map itself

Click empty ground to see the map's own settings: name, width and depth, and icons for a new map and a copy of this one, and **Delete this map**. Press Enter after you type a size.

![The settings of the map](pictures/admin-map-settings.webp)

### A camera route before the presentation

The camera can fly through a few views of the map before each presentation, and then show the whole map. Every map has its own route.

1. In **Edit map**, click empty ground. **Camera route** is at the bottom of the panel.
2. Turn, move and zoom the map until you like the view, then press **Add this view**. Do the same for the next ones, up to 12.
3. Set the **Length** with the slider, and press the play icon to see it.

![The camera route of a map](pictures/admin-camera-route.webp)

- **Change it:** click a view to go to it. The icons beside it put the view on the screen in its place, move it up, or remove it.
- **When it plays:** when you open Presentation, open the page, or pick another map in Presentation. The play icon at the bottom right plays it again. It also plays when **Animation** is off.
- **End it early:** press **Skip** or Esc, or click the map.
- **For everyone else:** the route is saved with the map, in your browser and in the map file. Others see it once they open that file, or once the file is in the `demomap/` folder of the website.
- A computer that is set to show less motion plays it only with the play icon.

### Construction templates

**Templates** holds the lists of stages and steps that buildings use. Each building keeps its own copy, so changing a template doesn't change buildings that already have it.

![Construction templates](pictures/admin-templates.webp)

## Traffic and parking

You have the same tools as the security team. The [guide for everyone](guide-for-everyone.md#security-team-traffic-routes-and-parking) shows each one.

## Inside buildings

Every building has an inside, floor by floor. The operation team draws it, and you can too. Everyone else can look.

![The ground floor of the demo data center](pictures/inside-plan.webp)

Open one with **Inside buildings** at the top and a click on the building, or with **Open the inside** in a building's settings or under Tracking. **Back to campus** or Esc takes you back. The [guide for everyone](guide-for-everyone.md#operation-team) shows how to draw.

What you do on the campus map changes the inside like this:

| On the campus map | Inside |
| --- | --- |
| Resize a building | The drawing keeps its real size. What is now outside the walls turns red, and nothing is deleted |
| Turn or mirror a building | The drawing turns or mirrors with it |
| Take floors away | Their drawings are kept and marked, and fit again when the floors come back |
| Copy, paste or save as a set | The inside goes along |
| Delete a building | The inside goes with it. Undo brings both back |

**Move everyone to this version together.** The page as it was before December 24 doesn't know about insides. If someone opens your map there and saves it, the drawings are gone from that file.

**Keep real layouts private.** A drawing is in your browser, in the map file and in the operation team's file. Anything you put in this repository, such as in `demomap/`, can be read by anyone if the repository or its website is public. The insides in the demo map are made up.

## Take in a team's work

The security, budget, construction and operation teams all work the same way:

1. Send them the map: **Files > Save this map as a file**.
2. They change their own part, and send you one file. It holds that part only.
3. Pick **Files > Open files** and choose it. You can choose several files at once, and they come up one after the other.

![The budget team's changes, before they go in](pictures/admin-review-budget.webp)

The page lists what is new, changed and removed, with the value before and after. Untick what you don't want. If you both changed the same item, yours stays unless you pick theirs. Nothing outside that team's part can change, and Undo takes it all back.

- **From the construction team,** steps that different people ticked are added up, so two files with different steps never clash.
- **From the security team,** the traffic layer from before is also kept as a version under **History**.
- **From the operation team,** the changes are listed floor by floor. **Use none** beside a floor leaves that whole floor out.
- If you removed a building that a team worked on, its rows say so and can't go in.

![The construction team's changes](pictures/admin-review-construction.webp)

![The security team's changes](pictures/admin-review-traffic.webp)

![The operation team's changes, floor by floor](pictures/admin-review-inside.webp)

## The review queue

Anyone can suggest a new object. It waits in **Suggestions** until you decide, and shows on the map as an orange dashed outline there. People vote on whether it is really there. Votes never add anything by themselves: they put the most confirmed ones at the top of your list.

![The review queue](pictures/admin-suggestions.webp)

1. **Open files** at the bottom of the panel takes in what people sent you. Pick as many files as you like at once. Votes from different people add up, and the same file twice counts once.
2. **Show on the map** takes you to a suggestion.
3. **Accept** puts it on the map. To adjust it afterwards, click it in Edit map. **Decline** takes it off the list, with a reason if you give one.
4. **Save map for everyone** makes one file with the new map, the queue and the votes so far. Send that out, and people can vote on what others suggested and see what you decided.

A decision isn't final: under **Decided**, **Back to the queue** puts it back.

Suggestions are for new objects only. Moving or removing something stays with you.

**What a vote is worth:** the page counts one vote per browser. It can't check who voted, so someone could vote twice from two browsers. The names people type aren't checked either.

## Files

![The Files window for an admin](pictures/admin-files.webp)

| | What it does |
| --- | --- |
| **Save this map as a file** | One map with everything on it: progress, budget, purchase orders, the insides of buildings and the queue. Think about who you send it to |
| **Open files** | A map, a team's changes, or people's suggestions and votes, several at once. For a map you already have, it asks whether to replace it or keep both |
| **Import from OpenStreetMap** | Builds a real place from the free world map: buildings, roads, walkways, parking. One-way directions, lanes, bridges and roundabouts come along where the world map has them. A bridge over another road gets a height of 7 m, which is an estimate you can change |
| **Back up everything** | All maps, templates, sets and suggestions in one file |
| **As text** | Copy the data out or paste it in |
| **Reset to sample data** | Replaces all your maps with the sample. It asks first |

![Import from OpenStreetMap](pictures/admin-openstreetmap.webp)

With the page open in two tabs of the same browser, a change in one shows in the other.

## Progress and budget

**Tracking** has the list of buildings, the unpaid list and the phases.

![Tracking](pictures/admin-tracking.webp)

### One building

Click a building. Tick its steps, set its target date and milestones, mark it as blocked with a note, and add links to steps. A building with two halves has progress for each. Shift-click buildings to compare them.

![One building](pictures/admin-building.webp)

### Phases, budget, purchase requests and orders

A phase is a group of buildings with one budget. Each phase has its tranches (planned and received), its purchase orders and what is paid. The budget team can change all of this too. The execution rate is what is used divided by what has been received.

![Budget phases](pictures/admin-phases.webp)

**Purchase requests** are what was asked for and isn't ordered yet. They have a **Request** tag and their own total, and don't count as used, so they don't change the execution rate. When one is ordered, pick the pencil beside **Budget** and change its type to Order.

![Purchase requests and orders of one building](pictures/budget-requests.webp)

With the up arrow beside **PO list** in a phase you can upload a list of requests and orders as a CSV file. The **Type** column says PR or PO. A row without a type is an order, or keeps the type it already has on the map. A column that your file leaves out stays as it is on the map. You see what will be added, updated and removed before anything is saved. The down arrow gives you a template to start from. **Waiting to be paid** lists finished work with money still open.

## What people see

- **View and layers:** Overview, Construction progress or Budget; labels as names or cards; Current or Realistic 3D, in daylight or at dusk; traffic and parking on or off.
- **Display settings** (the sliders at the top right)**:** typeface, label size, building names, animation, and the cards on the left. **Download this map** and **Download this template** are for the demo folders of a web server.

![The budget view](pictures/look-budget.webp)

![Display](pictures/admin-display.webp)

![Realistic 3D at dusk](pictures/look-dusk.webp)

## Shortcuts

| Keys | What they do |
| --- | --- |
| Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z | Undo, redo |
| Ctrl/Cmd+C, V, D | Copy, paste, duplicate |
| Delete | Delete what is picked, unless it's locked |
| Arrow keys | Nudge by 0.5 m. With Shift, by 5 m |
| Shift-click | Pick one more |
| V, H, or hold Space | Pick, hand, hand for now |
| Z Enter, then W, O or E and Enter | Zoom to a window, to objects, or to everything |
| Enter, Backspace, Esc | Finish a line, take back a point, cancel |

## On a web server

The page also works from a web server or GitHub Pages. There it reads its default settings from `config.json`, including the role a new visitor starts with, and maps, templates and logos from folders. The [README](../README.md) explains these.

## Limits

- **Each browser has its own copy.** Nothing is shared until someone sends a file.
- **Roles don't protect anything.** A real lock needs a server with sign-in.
- **Budget travels with the map file.** Viewers can see it, as they can on the page.
- **The inside travels with the map file too.** Leave a layout out if not everyone who gets the map may see it.
- **One building holds up to 1,500 objects inside.** A row of racks counts as one. A full data center floor takes about 6 KB of the 5 MB or so that a browser keeps for the page.
- **On a phone or tablet,** maps over about 1 km a side ask before they open.
