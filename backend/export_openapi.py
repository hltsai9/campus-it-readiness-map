"""Writes the API's OpenAPI schema to frontend/src/shared/openapi.json.
The front end turns it into TypeScript types with `npm run gen:api`, so both sides share one schema."""
import json
import os
import tempfile
from pathlib import Path

from app.config import REPO_ROOT, Settings
from app.main import create_app

tmp = Path(tempfile.mkdtemp())
app = create_app(Settings(data_dir=tmp, change_dir=tmp / ".changes", owner="owner", static_dir=None))
out = REPO_ROOT / "frontend" / "src" / "shared" / "openapi.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(app.openapi(), indent=2) + "\n", encoding="utf-8")
print("wrote", os.path.relpath(out, REPO_ROOT))
