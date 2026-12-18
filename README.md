# Campus IT Readiness Map

Interactive 3D map of campus buildings showing IT readiness (IT ready, In progress, Blocked, Not started), construction steps, budget phases with tranches, purchase orders, traffic routes and an editor for every map.

Since December 17, 2026 the app is real code: a **React + TypeScript** front end in `frontend/` and a small **Python (FastAPI)** server in `backend/`. The design canvas file is kept, frozen, in `design/` as the reference the code was ported from.

## Run it

**With the server (phase 2, saves to the demo folders):**

```sh
cd frontend && npm ci && npx vite build && cd ..
pip install -r backend/requirements.txt
cd backend && uvicorn main:app --port 8000
```

Open http://localhost:8000. Every edit is saved to the server: each map is a file in `demomap/`, each construction template a file in `demosop/`, and uploaded logos go to `demologo/`. The button next to **Display** shows whether edits are saved, the change history with **Undo**, and **Move my browser data to the server** (for maps you made before the server existed).

Settings (environment variables):

| Variable | Default | What it does |
|---|---|---|
| `CAMPUS_DATA_DIR` | the repo root | Folder with `demomap/`, `demosop/` and `demologo/` |
| `CAMPUS_CHANGE_DIR` | `<data dir>/.changes` | The change log, one JSON file per change |
| `CAMPUS_OWNER` | `owner` | The one user until SSO sign-in (phase 3) |
| `CAMPUS_STATIC_DIR` | `frontend/dist` | The built front end served at `/` |

Or as one container: `docker build -t campus-map .` then `docker run -p 8000:8000 -v /srv/campus-map:/data -e CAMPUS_OWNER=your-name campus-map`. An empty `/data` gets the demo folders on first start. The container runs as user and group 1001, so the mounted folder must be writable by 1001 (`sudo chown -R 1001:1001 /srv/campus-map`).

**Deploying to Kubernetes with Azure Pipelines:** the pipeline is `deploy/azure-pipelines/azure-pipelines.yml`, the Kubernetes files are in `deploy/k8s/`, and the steps (setup, deploy, rollback, backup) are in [deploy/DEPLOYMENT_SOP.md](deploy/DEPLOYMENT_SOP.md).

**Deploying to a single campus server (no Kubernetes):** follow the deployment SOP, a Claude Doc at https://claude.ai/artifact/EfXCG1jncJuFCsEFuhyySk (systemd or Docker, nginx with HTTPS and campus-only access, updates, backups).

**Without the server (phase 1, saves in the browser):** `cd frontend && npm run dev`, or serve `frontend/dist` from any web server. It loads `demomap/` and `demosop/` as starting data and saves edits in the browser, as the old standalone page did. Add `?storage=browser` to force this even when the server is there.

## Tests

```sh
cd frontend
npm run typecheck          # TypeScript
npm test                   # Vitest: progress, budget and PO rules, PO upload parsing, every demo file
npx vite build && node e2e/smoke.mjs                 # headless Chrome: modes, editing, duplicate, traffic, PO upload, 3D, reload
node e2e/smoke.mjs http://127.0.0.1:8000/            # the same against the server
node e2e/server.mjs http://127.0.0.1:8000/           # server only: saving, change history and Undo, moving browser data
node e2e/compare.mjs /tmp/compare                    # screenshots of every mode next to the frozen design build
cd ../backend && python -m pytest -q                 # API, folders, change log, undo, migration, every demo file
```

Run the server checks against a copy of the demo folders (`CAMPUS_DATA_DIR=/tmp/copy`), because they edit data. GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`).

## How the code is laid out

- `frontend/src/screens/`: Presentation, Tracking and Edit panels, one file per panel, plus the Display and server panels.
- `frontend/src/map/`: the Current look (CSS 3D) and the Realistic 3D look (three.js r147). Both stay.
- `frontend/src/domain/`: the rules: progress, money (`progress.ts`, `funding.ts`), PO upload parsing, road network for cars, and the data migration (`normalize.ts`, `budget.ts`).
- `frontend/src/store/`: the controller that holds the open data and UI state (`Controller.tsx`), its actions by job (`actions/`), and the view model the screens render (`viewModel.ts`).
- `frontend/src/storage/`: the one storage interface, with a browser version and a server version.
- `frontend/src/shared/`: TypeScript types generated from the server's OpenAPI schema. Refresh with `python3 backend/export_openapi.py && cd frontend && npm run gen:api`.
- `backend/main.py`: the API. `backend/app/`: the Pydantic models that are the schema (`models.py`), the migration of old map JSON (`migrate.py`) and folder storage with the change log (`store.py`).
- `design/`: the frozen `Main.dc.html`, `canvas.json`, the old standalone page (`standalone.html`) and its build tools, plus the one-time converters that started `frontend/src`.

Much of the ported code (the controller, view model and older rules) still carries `// @ts-nocheck` from the move. New code is strictly typed. Typing the ported files, screen by screen, is follow-up work.

## Data format

Maps, templates and logos are the same JSON as Edit mode's Export / Import, one file per map and one per template.

- **Maps** (`demomap/*.json`, listed in `demomap/index.json`): `id`, `name`, `mapW`, `mapD`, `buildings`, `roads`, `greens`, `skybridges`, `movers`, `phases`, `pos`, `traffic`, and `schemaVersion`.
- **Templates** (`demosop/*.json`, listed in `demosop/index.json`): `{ id, name, stages, steps }`. They win over same-id copies inside map files.
- **Logos** (`demologo/`, listed in `demologo/index.json` as file names or `{ "file", "name" }`).

**Funding (schema 2).** A building lists every funding phase that pays for it in `phaseIds`. Purchase orders live on the map in `pos`. Each PO is paid by one phase (`phaseId`) and serves one or more buildings (`buildings: [{ id, share }]`), where `share` is a rough percent for that building, or `null` to split what is left evenly. Older files, with one `phaseId` per building and POs under `budget.pos`, still load: each PO moves to its building's phase and serves that building in full. The browser and the server both do this.

**PO upload.** The CSV columns are the same as before. The Building cell can name several buildings with optional shares: `FAB-A 60%; FAB-B 40%`. Every building must be in the phase the file is uploaded to.

## Change log

Every save on the server is recorded with who made it and the whole map or template before and after, so any change can be undone, even though campus IT also replicates the database later on (a replica copies a bad edit too). Quick repeat saves of the same map by the same person within two minutes count as one change.

## What's next

MariaDB replaces the folders after phase 2 (the storage interface on the server is the only part that changes). SSO sign-in through the campus identity provider is phase 3; `current_user()` in `backend/main.py` is where it plugs in.
