import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import REPO_ROOT, Settings
from app.main import create_app


@pytest.fixture()
def data_dir(tmp_path: Path) -> Path:
    for f in ("demomap", "demosop", "demologo"):
        shutil.copytree(REPO_ROOT / f, tmp_path / f)
    return tmp_path


@pytest.fixture()
def client(data_dir: Path) -> TestClient:
    s = Settings(data_dir=data_dir, change_dir=data_dir / ".changes", owner="tester", static_dir=None)
    return TestClient(create_app(s))
