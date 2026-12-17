# CLAUDE.md

Instructions for Claude when working in this repository.

## What this repo is

The **Campus IT Readiness Map**. Since December 17, 2026 it is real code:

- `frontend/`: React 18 + TypeScript + Vite. Screens in `src/screens/`, the two 3D looks in `src/map/`
  (both are kept for good), rules in `src/domain/`, the controller in `src/store/`, saving in `src/storage/`.
- `backend/`: Python, FastAPI + Pydantic. Phase 2 saves to the `demomap/`, `demosop/` and `demologo/` folders
  and keeps a change log for undo. MariaDB replaces the folders later; SSO (OIDC) is phase 3.
  The app starts with `cd backend && uvicorn main:app` (the API is `backend/main.py`, the rest lives in `backend/app/`).
- `design/`: the frozen design (`Main.dc.html`, `canvas.json`) the code was ported from, the old standalone page
  (`standalone.html`) and its build tools, and the one-time converters (`dc2tsx.js`, `split_logic.py`).

The design canvas is now only for sketching new screens. Behavior is built in the code, not in `Main.dc.html`.
The old "update it = rebuild index.html from the design" flow is retired. If the owner says the design changed,
ask what to bring over, then build it in `frontend/` by hand.

The plan is the Claude Doc "Campus IT Readiness Map: plan for moving to real code"
(https://claude.ai/artifact/MXo6b2PBqgCEZYxyZRM4PS).

## Working on it

- All saving goes through the `AppStorage` interface (`frontend/src/storage/types.ts`): `BrowserStorage` or
  `ServerStorage`. Screens never call `localStorage` or `fetch` for data directly.
- The schema is written once, as Pydantic models in `backend/app/models.py`. After changing them run
  `python3 backend/export_openapi.py && cd frontend && npm run gen:api` and commit `src/shared/openapi.json`
  and `src/shared/api.ts`.
- Many ported files still start with `// @ts-nocheck`. Don't add new ones; type new code strictly. When you
  touch a ported file heavily, type it.
- Before pushing, run: `npm run typecheck`, `npm test`, `npx vite build && node e2e/smoke.mjs` in `frontend/`,
  and `python -m pytest -q` in `backend/`. For server changes, also start uvicorn on a **copy** of the demo
  folders (`CAMPUS_DATA_DIR=/tmp/copy`) and run `node e2e/smoke.mjs <url>` and `node e2e/server.mjs <url>`.
  Never run the e2e scripts against the repo's own demo folders: they edit data.
- `node e2e/compare.mjs` screenshots every mode next to the frozen design build, for "looks the same" checks.

## Release notes

`RELEASE_NOTES.md` lists what changed each day, newest first, in plain words for the owner (dates in
Phoenix time). Add to it in the same commit as every user-facing change.

## Data format the owner wants

- **Maps: one file per map** in `demomap/`, listed in `demomap/index.json` (e.g. `["main-campus.json"]`).
  A map file is the map object itself: `id`, `name`, `mapW`, `mapD`, `buildings`, `roads`, `greens`,
  `skybridges`, `movers`, and whatever new fields the design adds. **Never** use one big multi-map export
  file. Map files don't need `templates`, which come from demosop.
- **SOP templates: one file per template** in `demosop/`, listed in `demosop/index.json`.
  A template file is `{ id, name, stages, steps }`. File name = slugified template name.
  demosop templates win over same-id copies inside map files.
- **Logos** for buildings can live in `demologo/`, listed in `demologo/index.json` (file names, or
  `{ "file", "name" }`). Keep the sample logos generic (no real brands).
- **Funding (map schema 2):** buildings have `phaseIds` (several phases can fund one building); POs live on
  the map in `pos`, each with one `phaseId` (the phase that pays it) and `buildings: [{ id, share }]`
  (`share` = rough percent, `null` = even split of what's left). Old data (one `phaseId` per building, POs in
  `budget.pos`) is migrated on load in both `frontend/src/domain/budget.ts` (`fixPhases`) and
  `backend/app/migrate.py`. Keep the two in step and covered by tests.
- The loader also accepts full Export/Import JSON and `?map=<name>` (single file). Those are kept for
  compatibility, not as the preferred format.

## Behavior notes and gotchas

- **Roof halves:** each building has `splitDir`. `"ew"` (the default, also used when the field is missing)
  means the dividing line runs east–west, so the halves are **north / south**, and the first half is drawn on
  the **south** side. `"ns"` means the halves are **west / east** (first half west). The default must stay north/south.
- **Browser storage wins (browser mode only).** Saved edits in localStorage (`campus-it-readiness:v1`) take priority over
  built-in defaults and demo files. Newly listed maps/templates are added as new tabs/templates, but changed
  content only shows after **Reset** in Edit mode or clearing site data. When the owner says "it's not
  showing the new ones", check this first.
- Buildings carry their own copy of steps. Changing a template doesn't rewrite steps already on buildings.
- `fetch` of demo files only works over HTTP(S), not `file://`.
- On the server, a quick series of saves to one map by one person within two minutes is one change-log entry.
- The repo is private. GitHub Pages is not enabled. The owner decides whether to make anything public.
- Claude's GitHub access cannot create repositories. It can push to this one.
