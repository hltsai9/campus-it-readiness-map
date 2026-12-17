"""Settings, read from environment variables.

CAMPUS_DATA_DIR    Folder that holds demomap/, demosop/ and demologo/ (default: the repo root).
CAMPUS_CHANGE_DIR  Folder for the change log (default: <data dir>/.changes).
CAMPUS_OWNER       The one user until SSO arrives in phase 3 (default: "owner").
CAMPUS_STATIC_DIR  The built front end to serve at / (default: frontend/dist, if it exists).
"""
from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


@dataclass(frozen=True)
class Settings:
    data_dir: Path
    change_dir: Path
    owner: str
    static_dir: Path | None

    @staticmethod
    def from_env() -> "Settings":
        data_dir = Path(os.environ.get("CAMPUS_DATA_DIR", REPO_ROOT)).resolve()
        change_dir = Path(os.environ.get("CAMPUS_CHANGE_DIR", data_dir / ".changes")).resolve()
        static = os.environ.get("CAMPUS_STATIC_DIR")
        static_dir = Path(static).resolve() if static else REPO_ROOT / "frontend" / "dist"
        return Settings(
            data_dir=data_dir,
            change_dir=change_dir,
            owner=os.environ.get("CAMPUS_OWNER", "owner").strip() or "owner",
            static_dir=static_dir if static_dir.is_dir() else None,
        )
