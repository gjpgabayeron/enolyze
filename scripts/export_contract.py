"""Regenerate the committed contract files.

``openapi.json`` drives frontend type generation; ``schemas/*.schema.json`` are
what the contract tests validate against. Run with ``--check`` in CI to fail on
drift (spec §7: schemas are committed, not generated at test time).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from api.main import app  # noqa: E402
from api.schemas import (  # noqa: E402
    BaselinesResponse,
    ErrorResponse,
    HealthResponse,
    SimulateResponse,
)

SCHEMAS = {
    "baselines": BaselinesResponse,
    "simulate": SimulateResponse,
    "health": HealthResponse,
    "error": ErrorResponse,
}


def _dumps(payload: Any) -> str:
    return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"


def render() -> dict[Path, str]:
    files = {ROOT / "openapi.json": _dumps(app.openapi())}
    for name, model in SCHEMAS.items():
        files[ROOT / "schemas" / f"{name}.schema.json"] = _dumps(model.model_json_schema())
    return files


def main(argv: list[str]) -> int:
    check = "--check" in argv
    stale: list[str] = []
    for path, content in render().items():
        existing = path.read_text(encoding="utf-8") if path.exists() else None
        if existing == content:
            continue
        if check:
            stale.append(str(path.relative_to(ROOT)))
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    if stale:
        print("Contract files are stale. Run: uv run python scripts/export_contract.py")
        for name in stale:
            print(f"  - {name}")
        return 1

    print("contract files up to date" if check else "contract files written")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
