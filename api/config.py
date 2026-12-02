"""Runtime configuration, read once at import time (spec §7).

Deliberately dependency-free: three environment variables do not justify a
settings library, and reading ``os.environ`` directly keeps the deployed
container's behaviour identical to a local ``uv run``.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

_TRUE = {"1", "true", "yes", "on"}


def _flag(name: str, default: str) -> bool:
    return os.getenv(name, default).strip().lower() in _TRUE


@dataclass(frozen=True, slots=True)
class Settings:
    mock_mode: bool
    artifact_dir: Path
    allowed_origins: tuple[str, ...]
    web_dist_dir: Path

    @classmethod
    def from_env(cls) -> Settings:
        raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")
        origins = tuple(origin.strip() for origin in raw_origins.split(",") if origin.strip())
        return cls(
            mock_mode=_flag("MOCK_MODE", "1"),
            artifact_dir=Path(os.getenv("ARTIFACT_DIR", str(REPO_ROOT / "artifacts"))),
            allowed_origins=origins,
            web_dist_dir=REPO_ROOT / "web" / "dist",
        )


settings = Settings.from_env()
