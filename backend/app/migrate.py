"""Versioned migration of map JSON. The front end's normalize() does the same in the browser
(frontend/src/domain/budget.ts fixPhases), so old files and old browser data both come across.

Schema 1: a building has one phaseId, and its POs sit on it (budget.pos).
Schema 2: a building lists every phase that funds it (phaseIds). POs live on the map, each linked
          to the phase that pays it and to the buildings it serves, with an optional share.
          An old PO moves to its building's phase and serves that building in full.
"""
from __future__ import annotations

import copy
from typing import Any

MAP_SCHEMA = 2


def migrate_map(doc: dict[str, Any]) -> dict[str, Any]:
    version = doc.get("schemaVersion") or 1
    if version >= MAP_SCHEMA and "pos" in doc:
        return doc
    m = copy.deepcopy(doc)
    buildings = [b for b in m.get("buildings") or [] if isinstance(b, dict)]
    known = {p.get("id") for p in m.get("phases") or [] if isinstance(p, dict)}
    pos: list[dict[str, Any]] = list(m.get("pos") or [])
    for b in buildings:
        if not isinstance(b.get("phaseIds"), list):
            ph = b.get("phaseId") or ""
            b["phaseIds"] = [ph] if ph in known else []
        budget = b.get("budget") or {}
        for o in budget.get("pos") or []:
            if not isinstance(o, dict) or not o.get("id"):
                continue
            po = {k: v for k, v in o.items()}
            po["phaseId"] = b["phaseIds"][0] if b["phaseIds"] else ""
            po["buildings"] = [{"id": b.get("id"), "share": None}]
            pos.append(po)
        b.pop("budget", None)
        b.pop("phaseId", None)
    m["pos"] = pos
    m["schemaVersion"] = MAP_SCHEMA
    return m
