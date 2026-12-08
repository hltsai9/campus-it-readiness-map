# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness status (IT ready, In progress, Blocked, Not started), with an SOP checklist, milestones and an editor for each building.

**Open `index.html` in any browser.** It is a single self-contained page (fonts load from Google Fonts), and it also works as a GitHub Pages site.

Changes you make (ticked steps, edits, new maps) are saved in your browser's local storage. Use Export / Import in Edit mode to move data between browsers.

## Files

- `index.html`: the standalone map page
- `Main.dc.html`: the original design source from the Claude design canvas
- `canvas.json`: canvas layout metadata
- `tools/`: script that rebuilds `index.html` from `Main.dc.html` (`cd tools && npm install && npm run build`)

The standalone page uses [Preact](https://preactjs.com) (MIT License), bundled inline.
