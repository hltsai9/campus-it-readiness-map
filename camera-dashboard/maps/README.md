# Your room map goes here

The page opens the map in **`room-map.js`** from this folder. Without that file it shows a made-up sample.

1. Open `index.html`, open the map with the map icon at the top, and draw your rooms, racks, doors and cameras.
2. Press **Save as a file**. The browser saves `room-map.js` in your downloads.
3. Move it into this folder, keep the name `room-map.js`, and reload the page.

If the browser named it something like `room-map (1).js`, rename it to `room-map.js`.

- **One file holds the whole map**, with all its rooms and floors. It can be a single floor, like floor 3 alone.
- **Changes you make on the page** stay in your browser until you save the file again and replace the one here.
- **To see what a map file looks like**, open `sample-map.js`. It is made up.
- **Drew it on the claude.ai page?** Press **Copy as text** there, and save the text as `room-map.js` here.

## Add your device list

**Find a device** answers from a made-up list until this folder holds a file named **`devices.csv`**. In Excel, save your list
as CSV under that name, put it in this folder and reload the page. No code is needed.

| Device | Rack |
| --- | --- |
| sample-switch-01 | Data hall 1-C07 |
| sample-server-02 | Network room-M03 |

- **Two columns:** the device name, and the room and rack in one value. The rack is what follows the last dash.
- **Three columns also work:** `Device`, `Room` and `Rack`. Other columns are ignored.
- **Room and rack names have to match the map.** Capitals, spaces and leading zeros don't matter, so `C07` finds `C-7`.
- **The page has to come from a web server or your platform.** A page opened by double-clicking `index.html` can't read the
  file by itself. Look up a device, and it offers a button to choose the file.
- **If a device isn't found**, the page says whether it read the file, how many devices are in it, and which names come close.
- **To change the list**, replace the file and reload the page. Everyone who opens the page can read it.

`sample-devices.csv` shows the format. It is made up.

## Or connect your device website

Instead of a list, or for devices that aren't in it, the page can ask your device website. It does so when this folder holds a
file named **`device-lookup.js`**.

1. Copy `sample-device-lookup.js` to `device-lookup.js` in this folder.
2. Put in your website's address, with `{name}` where the device name goes, and where the room and rack stand in its answer.
3. Reload the page and look up a device you know.

- **The website has to allow this page to ask it.** Browsers block a page from reading another website unless that website
  names the page's address in its CORS settings (`Access-Control-Allow-Origin`). If it can't, let your platform pass the
  question on, and put that address in the file instead.
- **If people have to sign in there**, set `signedIn: true`. The website then also has to allow signed-in requests from this page.
- **Room and rack names have to match the map.** Capitals, spaces and leading zeros don't matter, so `Rack C7` finds `C-07`.
- **Never put a password or an access key in the file.** Everyone who opens the page can read it.

**This repository is public.** Git ignores `room-map.js`, `devices.csv` and `device-lookup.js`, so your real map, devices and website aren't committed
by accident. That doesn't stop an upload through GitHub's website, so please don't upload them there.
