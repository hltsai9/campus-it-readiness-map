# Data center camera dashboard (prototype)

A page to try two things together: a wall of cameras that shows the right ones when an alert comes in, and a map of the
data center where you draw the rooms, racks, doors and cameras yourself. The pictures, alerts and people are made up, and
nothing is connected to a real system.

## Open it

1. On this branch, press **Code**, then **Download ZIP**, and unzip it.
2. Open `camera-dashboard/index.html` in a browser. It needs no installation and no server.

## Use your own room map

1. Open **Map** at the top, then press **Start empty** in the panel. Set the width and depth, and the number of the
   floor your map is on. Floors without a map are left out, so it can be floor 3 alone.
2. Draw the rooms first, then racks and doors, then place the cameras. **Suggest cameras for this floor** places a first set.
3. Press **Save as a file**. The browser saves `room-map.js` in your downloads.
4. Move it into `camera-dashboard/maps/` and reload the page. From then on, `index.html` opens with your map.

More in [camera-dashboard/maps](camera-dashboard/maps/README.md).

**This repository is public.** Git ignores `maps/room-map.js`, so your real map isn't committed by accident. That doesn't
stop an upload through GitHub's website, so please keep real rooms, camera positions and names out of it there too.

## Files, in `camera-dashboard/`

| File | What it holds |
| --- | --- |
| `index.html`, `page.css` | The page and its look |
| `dom.js` | Puts everything on the page as plain elements and text, so no markup from a map or a name can run |
| `wall.js` | The camera wall, sample alerts and sample badge records |
| `maps/` | The folder for your own map, `room-map.js`, with a made-up sample beside it |
| `map.js` | The map view: its panel, reading and saving the map |
| `cameras.js` | What each camera sees, worked out from the map |
| `scene.js` | Draws each camera's sample picture from the map: the walls, doors, racks and units in front of it |
| `drawing.js`, `tool.css`, `view3d.js` | The drawing tool, copied from the inside view of the campus map (branch `easier-editing`) |
| `three.min.js`, `RoomEnvironment.js`, `three-LICENSE` | three.js (MIT), for the 3D view |

This branch has no `index.html` at the top and no workflow, so the campus map's website leaves it out.
