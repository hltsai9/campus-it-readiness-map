"""The JSON API. Run it with:  uvicorn main:app --port 8000   (from the backend/ folder)

It also serves the demo folders (so the page's logo picker and demo loading keep working) and the
built front end at /, so one process runs the whole app.
"""

import logging
from pathlib import Path
from typing import Annotated, Optional

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app import __doc__ as app_doc
from app.config import Settings
from app.models import AppData, CampusMap, ChangeDetail, ChangeEntry, Health, ImportResult, LogoItem, SaveResult, Template
from app.store import FolderStore, NotFound

VERSION = "0.2.0"
MAX_LOGO_BYTES = 10 * 1024 * 1024


def create_app(settings: Optional[Settings] = None) -> FastAPI:
    settings = settings or Settings.from_env()
    store = FolderStore(settings.data_dir, settings.change_dir)
    app = FastAPI(title="Campus IT Readiness Map API", version=VERSION, description=app_doc or "")
    app.state.settings = settings
    app.state.store = store
    logging.basicConfig(level=logging.INFO)

    def current_user() -> str:
        """Who is making the request. One owner from configuration until SSO (phase 3) plugs in here."""
        return settings.owner

    User = Annotated[str, Depends(current_user)]

    @app.exception_handler(NotFound)
    async def _nf(_: Request, e: NotFound) -> JSONResponse:
        return JSONResponse(status_code=404, content={"detail": f"Not found: {e}"})

    @app.get("/api/health", response_model=Health, tags=["app"])
    def health(user: User) -> Health:
        return Health(ok=True, storage="folders", user=user, version=VERSION)

    @app.get("/api/state", response_model=AppData, tags=["app"], summary="Every map and template, as one Export / Import document")
    def get_state() -> AppData:
        maps = store.list_maps()
        return AppData(sample=False, templates=store.list_templates(), maps=maps,
                       activeMapId=maps[0].id if maps else None,
                       updatedAt=max((m.updatedAt for m in maps), default=""))

    @app.post("/api/import", response_model=ImportResult, tags=["app"],
              summary="Add or replace maps and templates from an Export document (used by Move my browser data to the server)")
    def import_state(body: AppData, user: User) -> ImportResult:
        changes: list[ChangeEntry] = []
        for t in body.templates:
            c = store.put("template", t, user)
            if c:
                changes.append(c)
        for m in body.maps:
            c = store.put("map", m, user)
            if c:
                changes.append(c)
        return ImportResult(maps=len(body.maps), templates=len(body.templates), changes=changes)

    # ---- maps ------------------------------------------------------------------------------------
    @app.get("/api/maps", response_model=list[CampusMap], tags=["maps"])
    def list_maps() -> list[CampusMap]:
        return store.list_maps()

    @app.get("/api/maps/{map_id}", response_model=CampusMap, tags=["maps"])
    def get_map(map_id: str) -> CampusMap:
        return store.get_map(map_id)

    @app.put("/api/maps/{map_id}", response_model=SaveResult, tags=["maps"])
    def put_map(map_id: str, body: CampusMap, user: User) -> SaveResult:
        if body.id != map_id:
            raise HTTPException(400, "The map id in the body doesn't match the address.")
        return SaveResult(ok=True, change=store.put("map", body, user))

    @app.delete("/api/maps/{map_id}", response_model=SaveResult, tags=["maps"])
    def delete_map(map_id: str, user: User) -> SaveResult:
        return SaveResult(ok=True, change=store.delete("map", map_id, user))

    # ---- templates -------------------------------------------------------------------------------
    @app.get("/api/templates", response_model=list[Template], tags=["templates"])
    def list_templates() -> list[Template]:
        return store.list_templates()

    @app.get("/api/templates/{tpl_id}", response_model=Template, tags=["templates"])
    def get_template(tpl_id: str) -> Template:
        return store.get_template(tpl_id)

    @app.put("/api/templates/{tpl_id}", response_model=SaveResult, tags=["templates"])
    def put_template(tpl_id: str, body: Template, user: User) -> SaveResult:
        if body.id != tpl_id:
            raise HTTPException(400, "The template id in the body doesn't match the address.")
        return SaveResult(ok=True, change=store.put("template", body, user))

    @app.delete("/api/templates/{tpl_id}", response_model=SaveResult, tags=["templates"])
    def delete_template(tpl_id: str, user: User) -> SaveResult:
        return SaveResult(ok=True, change=store.delete("template", tpl_id, user))

    # ---- logos -----------------------------------------------------------------------------------
    @app.get("/api/logos", response_model=list[LogoItem], tags=["logos"])
    def list_logos() -> list[LogoItem]:
        return [LogoItem(**x) for x in store.list_logos()]

    @app.post("/api/logos", response_model=LogoItem, tags=["logos"], summary="Add a picture to the demologo folder")
    async def add_logo(user: User, file: UploadFile = File(...), name: str = Form("")) -> LogoItem:
        data = await file.read(MAX_LOGO_BYTES + 1)
        if len(data) > MAX_LOGO_BYTES:
            raise HTTPException(413, "That picture is over 10 MB.")
        try:
            item, _ = store.add_logo(file.filename or "logo.png", data, name.strip()[:60], user)
        except ValueError as e:
            raise HTTPException(400, str(e)) from e
        return LogoItem(**item)

    # ---- change log ------------------------------------------------------------------------------
    @app.get("/api/changes", response_model=list[ChangeEntry], tags=["changes"], summary="Newest first")
    def list_changes(limit: int = Query(100, ge=1, le=1000), kind: Optional[str] = None, key: Optional[str] = None) -> list[ChangeEntry]:
        return store.changes.list(limit=limit, kind=kind, key=key)

    @app.get("/api/changes/{change_id}", response_model=ChangeDetail, tags=["changes"])
    def get_change(change_id: str) -> ChangeDetail:
        return store.changes.get(change_id)

    @app.post("/api/changes/{change_id}/undo", response_model=ChangeEntry, tags=["changes"],
              summary="Put the map or template back the way it was before this change")
    def undo_change(change_id: str, user: User) -> ChangeEntry:
        try:
            return store.undo(change_id, user)
        except ValueError as e:
            raise HTTPException(400, str(e)) from e

    # ---- files -----------------------------------------------------------------------------------
    for folder in ("demomap", "demosop", "demologo"):
        app.mount(f"/{folder}", StaticFiles(directory=settings.data_dir / folder), name=folder)
    if settings.static_dir:
        static_dir: Path = settings.static_dir
        app.mount("/assets", StaticFiles(directory=static_dir / "assets", check_dir=False), name="assets")

        @app.get("/", include_in_schema=False)
        def index() -> FileResponse:
            return FileResponse(static_dir / "index.html", headers={"Cache-Control": "no-cache"})

    return app


app = create_app()
