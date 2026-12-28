# Data center camera dashboard (prototype)

A page to try two things together: a wall of cameras that shows the right ones when an alert comes in, and a map of the
data center where you draw the rooms, racks, doors and cameras yourself. The pictures, alerts and people are made up, and
nothing is connected to a real system.

## Open it

1. On this branch, press **Code**, then **Download ZIP**, and unzip it.
2. Open `camera-dashboard/index.html` in a browser. It needs no installation and no server.

## Draw your room and copy it

1. Open **Map** at the top, then press **Start empty** in the panel. Set the width, depth and number of floors.
2. Draw the rooms first, then racks and doors, then place the cameras. **Suggest cameras for this floor** places a first set.
3. Press **Copy as text** and keep the text. **Open a copied map** brings the map back in another browser.

The map is saved only in the browser you draw it in.

**This repository is public.** Keep the text of a real map, real camera positions and real names out of it.

## Files, in `camera-dashboard/`

| File | What it holds |
| --- | --- |
| `index.html`, `page.css` | The page and its look |
| `wall.js` | The camera wall, sample alerts and sample badge records |
| `map.js` | The map view: its panel, saving, and copying the map as text |
| `cameras.js` | What each camera sees, worked out from the map |
| `drawing.js`, `tool.css`, `view3d.js` | The drawing tool, copied from the inside view of the campus map (branch `easier-editing`) |
| `three.min.js`, `RoomEnvironment.js`, `three-LICENSE` | three.js (MIT), for the 3D view |

This branch has no `index.html` at the top and no workflow, so the campus map's website leaves it out.
