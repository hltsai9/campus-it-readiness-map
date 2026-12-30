# Data center camera dashboard (prototype)

A page to try two things together: a wall of cameras that shows the right ones when an alert comes in, and a map of the
data center where you draw the rooms, racks, doors and cameras yourself. The pictures, alerts and people are made up, and
nothing is connected to a real system.

## Open it

1. On this branch, press **Code**, then **Download ZIP**, and unzip it.
2. Open `camera-dashboard/index.html` in a browser. It needs no installation and no server.

The camera wall fills the screen, and the controls are icons. Rest the pointer on one, move to it with the Tab key, or hold
a finger on it to read what it does. A camera's name shows the same way. For a wall screen that nobody touches, open the
settings (the sliders at the top right) and turn on **Always show camera names**. The settings also hold how many cameras
show at once, how often they change, and the wall screen. The bell opens the alerts and the small map, and the flask in
there sends a sample alert. The sun or moon switches between light and dark.

After 20 seconds with no alert open, a sample alert comes in by itself, to show how the view changes. The next one comes
20 seconds after you close it. To turn this off, set `DEMO` to 0 in `wall.js`.

During an alert the map names the affected row and rack. The number sign on the map shows the numbers of all rows and racks.
Where they don't all fit, point at a rack to read its number.

When an alert is open, the pictures that belong to it are numbered, and the map beside the alert has the same numbers where those
cameras hang, with what each one sees. Point at any picture to light up its camera on the map, or at a camera to light up its
picture. The small map in the side panel stays away until you're back at all cameras.

The camera pictures are made up, but they follow your map. The browser works them out itself, so they start grainy and
get clearer. On Windows it uses the processor, because the graphics card can turn the screen black there. Elsewhere it uses
the graphics card, and changes to the processor when the card can't do it. Each one is kept, so a camera that comes back is not worked out again until the map
changes or the page is opened again. A browser that can do neither shows simple drawings instead, and says so.

## Use your own room map

1. Open the map with the map icon at the top, then press **Start empty** in the panel. Set the width and depth, and the number of the
   floor your map is on. Floors without a map are left out, so it can be floor 3 alone.
2. Draw the rooms first, then racks and doors, then place the cameras. **Suggest cameras for this floor** places a first set.
3. Press **Save as a file**. The browser saves `room-map.js` in your downloads.
4. Move it into `camera-dashboard/maps/` and reload the page. From then on, `index.html` opens with your map.

More in [camera-dashboard/maps](camera-dashboard/maps/README.md).

## Find a device

Type a device name in **Find a device**, or paste a whole alert, and press Enter. The page takes the device name out of the
text, looks up its room and rack, and shows the cameras that see the rack, the ways in and the rest of the room.

Until you add your own device list, `maps/devices.csv`, the answers come from a made-up list with two devices in every rack of the map,
such as `sample-switch-c07` and `sample-server-c07`. [camera-dashboard/maps](camera-dashboard/maps/README.md) says how to add
yours, or how to connect a device website.

## If you still see an old look

The map file holds only the rooms, racks, doors and cameras, so an old map can't bring back an old look. Usually it's one of these:

- **The browser or the platform kept old files.** Reload with Ctrl+Shift+R, or Cmd+Shift+R on a Mac.
- **Old and new files are mixed.** Replace the whole `camera-dashboard` folder and keep only your own files in `maps/`.
- **The browser can't draw the realistic pictures.** The page then says so and shows simple drawings.

The settings (the sliders at the top right) show the version of the page.

## Keep real data out of here

**This repository is public.** Git ignores `maps/room-map.js`, `maps/devices.csv` and `maps/device-lookup.js`, so your real map, your
devices and your device website's address aren't committed by accident. That doesn't stop an upload through GitHub's website, so please keep them
out of it there too.

## Files, in `camera-dashboard/`

| File | What it holds |
| --- | --- |
| `index.html`, `page.css` | The page and its look |
| `dom.js` | Puts everything on the page as plain elements and text, so no markup from a map or a name can run |
| `icons.js` | The icons, and the labels that show on hover, on focus or while held |
| `wall.js` | The camera wall, sample alerts and sample badge records |
| `lookup.js` | Finds the device name in a text, asks for its room and rack, and finds them on the map |
| `maps/` | The folder for your own map, `room-map.js`, and your device list, `devices.csv`, with made-up samples beside them |
| `map.js` | The map view: its panel, reading and saving the map |
| `cameras.js` | What each camera sees, worked out from the map |
| `footage.js` | Works out each camera's realistic picture from the map, on the graphics card, and keeps the pictures |
| `tracer.js` | Works out the same pictures on the processor, in the background |
| `scene.js` | What stands in each room, and the simple drawings for a browser that can't show the realistic pictures |
| `drawing.js`, `tool.css`, `view3d.js` | The drawing tool, copied from the inside view of the campus map (branch `easier-editing`) |
| `three.min.js`, `RoomEnvironment.js`, `three-LICENSE` | three.js (MIT), for the 3D view |

This branch has no `index.html` at the top and no workflow, so the campus map's website leaves it out.
