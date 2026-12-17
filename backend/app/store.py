"""Folder storage for phase 2: maps in demomap/, templates in demosop/, logos in demologo/.

Every folder has an index.json that lists its files, as the static page expects. One file per map
and one file per template. Writes are atomic (write a temp file, then rename).

Every change is written to the change log with the whole document before and after, so it can be
undone. Repeated saves of the same map by the same person within a couple of minutes are merged
into one log entry, which keeps the log readable while someone is dragging buildings around.
"""
from __future__ import annotations

import json
import logging
import os
import re
import secrets
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Literal, Optional

from .models import CampusMap, ChangeDetail, ChangeEntry, Template

log = logging.getLogger("campus.store")

Kind = Literal["map", "template"]
FOLDER: dict[str, str] = {"map": "demomap", "template": "demosop"}
MERGE_WINDOW = timedelta(minutes=2)
LOGO_TYPES = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def slugify(name: str, fallback: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", str(name or "").lower()).strip("-")
    return s or fallback


def _write_json(path: Path, obj: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(f".{path.name}.{secrets.token_hex(4)}.tmp")
    tmp.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def _read_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        log.warning("could not read %s: %s", path, e)
        return None


class NotFound(Exception):
    pass


class FolderStore:
    def __init__(self, data_dir: Path, change_dir: Path):
        self.data_dir = data_dir
        self.change_dir = change_dir
        self.lock = threading.RLock()
        for f in ("demomap", "demosop", "demologo"):
            (data_dir / f).mkdir(parents=True, exist_ok=True)
        change_dir.mkdir(parents=True, exist_ok=True)

    # ---- index files -------------------------------------------------------------------------
    def _index(self, folder: str) -> list[Any]:
        j = _read_json(self.data_dir / folder / "index.json")
        if isinstance(j, dict) and isinstance(j.get("files"), list):
            j = j["files"]
        return j if isinstance(j, list) else []

    def _files(self, folder: str) -> list[str]:
        out: list[str] = []
        for it in self._index(folder):
            f = it if isinstance(it, str) else (it.get("file") if isinstance(it, dict) else None)
            if isinstance(f, str) and re.fullmatch(r"[A-Za-z0-9_\-. ]+\.json", f) and f != "index.json" and f not in out:
                out.append(f)
        return out

    def _set_files(self, folder: str, files: list[str]) -> None:
        _write_json(self.data_dir / folder / "index.json", files)

    # ---- reading -----------------------------------------------------------------------------
    def _docs(self, kind: Kind) -> Iterable[tuple[str, dict[str, Any]]]:
        folder = FOLDER[kind]
        for f in self._files(folder):
            j = _read_json(self.data_dir / folder / f)
            if not isinstance(j, dict):
                continue
            if kind == "map":
                if not isinstance(j.get("buildings"), list) or isinstance(j.get("maps"), list):
                    log.warning("%s/%s is not a single-map file; skipped", folder, f)
                    continue
                j = dict(j)
                j.setdefault("id", "map-" + slugify(f[:-5], "map"))
                j.setdefault("name", f[:-5])
            else:
                if not isinstance(j.get("steps"), list):
                    continue
                j = dict(j)
                j.setdefault("id", slugify(f[:-5], "sop"))
            yield f, j

    def _find(self, kind: Kind, key: str) -> Optional[tuple[str, dict[str, Any]]]:
        for f, j in self._docs(kind):
            if str(j.get("id")) == key:
                return f, j
        return None

    def list_maps(self) -> list[CampusMap]:
        with self.lock:
            out, seen = [], set()
            for _, j in self._docs("map"):
                m = CampusMap.model_validate(j)
                if m.id in seen:
                    continue
                seen.add(m.id)
                out.append(m)
            return out

    def get_map(self, key: str) -> CampusMap:
        with self.lock:
            hit = self._find("map", key)
            if not hit:
                raise NotFound(key)
            return CampusMap.model_validate(hit[1])

    def list_templates(self) -> list[Template]:
        """Templates from demosop/, plus any carried inside map files that demosop/ doesn't have."""
        with self.lock:
            out: dict[str, Template] = {}
            for _, j in self._docs("template"):
                t = Template.model_validate(j)
                out.setdefault(t.id, t)
            for _, j in self._docs("map"):
                for t in j.get("templates") or []:
                    if isinstance(t, dict) and t.get("id") and t["id"] not in out and isinstance(t.get("steps"), list):
                        out[t["id"]] = Template.model_validate(t)
            return list(out.values())

    def get_template(self, key: str) -> Template:
        with self.lock:
            hit = self._find("template", key)
            if not hit:
                raise NotFound(key)
            return Template.model_validate(hit[1])

    # ---- writing -----------------------------------------------------------------------------
    def _new_file(self, folder: str, name: str, fallback: str) -> str:
        base = slugify(name, fallback)
        used = {p.name for p in (self.data_dir / folder).glob("*.json")}
        f, n = base + ".json", 1
        while f in used:
            n += 1
            f = f"{base}-{n}.json"
        return f

    def put(self, kind: Kind, doc: CampusMap | Template, user: str) -> ChangeEntry | None:
        """Creates or replaces one map or template. Returns the change, or None if nothing changed."""
        folder = FOLDER[kind]
        with self.lock:
            hit = self._find(kind, doc.id)
            before = hit[1] if hit else None
            body = doc.model_dump(mode="json", exclude_none=False)
            body.pop("templates", None)
            if kind == "map":
                body["createdBy"] = (before or {}).get("createdBy") or user
                body["updatedBy"] = user
                body["updatedAt"] = now_iso()
            if before is not None and _same(before, body):
                return None
            file = hit[0] if hit else self._new_file(folder, body.get("name", ""), "map" if kind == "map" else "sop")
            _write_json(self.data_dir / folder / file, body)
            files = self._files(folder)
            if file not in files:
                self._set_files(folder, files + [file])
            return self.changes.record(user, "update" if before else "create", kind, doc.id, body.get("name", ""), file, before, body)

    def delete(self, kind: Kind, key: str, user: str) -> ChangeEntry:
        folder = FOLDER[kind]
        with self.lock:
            hit = self._find(kind, key)
            if not hit:
                raise NotFound(key)
            file, before = hit
            (self.data_dir / folder / file).unlink(missing_ok=True)
            self._set_files(folder, [f for f in self._files(folder) if f != file])
            return self.changes.record(user, "delete", kind, key, before.get("name", ""), file, before, None)

    # ---- logos -------------------------------------------------------------------------------
    def list_logos(self) -> list[dict[str, str]]:
        out = []
        for it in self._index("demologo"):
            f = it if isinstance(it, str) else (it.get("file") if isinstance(it, dict) else None)
            if not isinstance(f, str) or Path(f).suffix.lower() not in LOGO_TYPES or "/" in f or ".." in f:
                continue
            nm = it.get("name") if isinstance(it, dict) and isinstance(it.get("name"), str) else ""
            nm = nm or re.sub(r"[-_]+", " ", Path(f).stem).strip().capitalize()
            out.append({"file": f, "name": nm[:60], "url": "demologo/" + f})
        return out

    def add_logo(self, filename: str, data: bytes, name: str, user: str) -> tuple[dict[str, str], ChangeEntry]:
        ext = Path(filename).suffix.lower()
        if ext not in LOGO_TYPES:
            raise ValueError("Logos can be PNG, JPG, WebP, GIF or SVG.")
        with self.lock:
            stem = slugify(Path(filename).stem, "logo")
            used = {p.name for p in (self.data_dir / "demologo").iterdir()}
            f, n = stem + ext, 1
            while f in used:
                n += 1
                f = f"{stem}-{n}{ext}"
            path = self.data_dir / "demologo" / f
            tmp = path.with_name(f".{f}.tmp")
            tmp.write_bytes(data)
            os.replace(tmp, path)
            idx = self._index("demologo")
            entry: Any = {"file": f, "name": name} if name else f
            _write_json(self.data_dir / "demologo" / "index.json", idx + [entry])
            item = {"file": f, "name": name or re.sub(r"[-_]+", " ", stem).capitalize(), "url": "demologo/" + f}
            ch = self.changes.record(user, "create", "logo", f, item["name"], f, None, {"file": f, "name": item["name"]})
            return item, ch

    # ---- undo --------------------------------------------------------------------------------
    def undo(self, change_id: str, user: str) -> ChangeEntry:
        with self.lock:
            c = self.changes.get(change_id)
            if c.kind == "logo":
                raise ValueError("Logo uploads can't be undone here. Remove the file from demologo/ instead.")
            kind: Kind = c.kind  # type: ignore[assignment]
            folder = FOLDER[kind]
            hit = self._find(kind, c.key)
            current = hit[1] if hit else None
            if c.before is None:
                if hit:
                    (self.data_dir / folder / hit[0]).unlink(missing_ok=True)
                    self._set_files(folder, [f for f in self._files(folder) if f != hit[0]])
            else:
                file = hit[0] if hit else (c.file if c.file and not (self.data_dir / folder / c.file).exists() else self._new_file(folder, c.before.get("name", ""), kind))
                _write_json(self.data_dir / folder / file, c.before)
                files = self._files(folder)
                if file not in files:
                    self._set_files(folder, files + [file])
            return self.changes.record(user, "undo", kind, c.key, c.name, c.file, current, c.before, undo_of=c.id, merge=False)

    @property
    def changes(self) -> "ChangeLog":
        if not hasattr(self, "_changes"):
            self._changes = ChangeLog(self.change_dir)
        return self._changes


def _same(a: dict[str, Any], b: dict[str, Any]) -> bool:
    skip = {"updatedAt", "updatedBy", "createdBy"}
    return {k: v for k, v in a.items() if k not in skip} == {k: v for k, v in b.items() if k not in skip}


class ChangeLog:
    """One JSON file per change in the change folder, named so they sort oldest first."""

    def __init__(self, folder: Path):
        self.folder = folder
        folder.mkdir(parents=True, exist_ok=True)

    def _path(self, cid: str) -> Path:
        if not re.fullmatch(r"[0-9TZ]+-[0-9a-f]+", cid):
            raise NotFound(cid)
        return self.folder / f"{cid}.json"

    def record(self, user: str, action: str, kind: str, key: str, name: str, file: str,
               before: Optional[dict[str, Any]], after: Optional[dict[str, Any]], undo_of: str = "", merge: bool = True) -> ChangeEntry:
        at = now_iso()
        if merge and action == "update":
            last = self._last()
            if last and last.user == user and last.kind == kind and last.key == key and last.action in ("update", "create") \
                    and datetime.fromisoformat(at.replace("Z", "+00:00")) - datetime.fromisoformat(last.at.replace("Z", "+00:00")) < MERGE_WINDOW:
                last.after = after
                last.at = at
                last.name = name
                _write_json(self._path(last.id), last.model_dump(mode="json"))
                return ChangeEntry(**last.model_dump(exclude={"before", "after"}))
        cid = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ") + "-" + secrets.token_hex(3)
        d = ChangeDetail(id=cid, at=at, user=user, action=action, kind=kind, key=key, name=name, file=file,
                         undoOf=undo_of, before=before, after=after)
        _write_json(self._path(cid), d.model_dump(mode="json"))
        return ChangeEntry(**d.model_dump(exclude={"before", "after"}))

    def _ids(self) -> list[str]:
        return sorted(p.stem for p in self.folder.glob("*.json"))

    def _last(self) -> Optional[ChangeDetail]:
        ids = self._ids()
        return self.get(ids[-1]) if ids else None

    def get(self, cid: str) -> ChangeDetail:
        j = _read_json(self._path(cid))
        if not isinstance(j, dict):
            raise NotFound(cid)
        return ChangeDetail.model_validate(j)

    def list(self, limit: int = 100, kind: Optional[str] = None, key: Optional[str] = None) -> list[ChangeEntry]:
        out: list[ChangeEntry] = []
        for cid in reversed(self._ids()):
            c = self.get(cid)
            if (kind and c.kind != kind) or (key and c.key != key):
                continue
            out.append(ChangeEntry(**c.model_dump(exclude={"before", "after"})))
            if len(out) >= limit:
                break
        return out
