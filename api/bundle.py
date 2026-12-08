"""Everything the routes need, assembled once at startup.

Mock mode and artifact mode differ only in *which* objects go in here; no route
branches on the mode (spec §5.1, §12).
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from typing import Any

from api.artifacts import ArtifactMissingError, ArtifactScorer
from api.config import Settings
from api.mock import MOCK_RANGES, MOCK_TEMPLATES, MockScorer
from api.protocols import Scorer
from api.schemas import FeatureRange, TemplateOut
from api.vocabulary import FEATURE_KEYS, WINE_TYPES


@dataclass(frozen=True, slots=True)
class Bundle:
    scorer: Scorer
    ranges: dict[str, dict[str, FeatureRange]]
    templates: dict[str, TemplateOut]


def _ranges(raw: Any) -> dict[str, dict[str, FeatureRange]]:
    ranges = {
        wine: {key: FeatureRange(**band) for key, band in bands.items()}
        for wine, bands in raw.items()
    }
    for wine in WINE_TYPES:
        missing = [key for key in FEATURE_KEYS if key not in ranges.get(wine, {})]
        if missing:
            raise ArtifactMissingError(f"baselines.json is missing ranges for {wine}: {missing[0]}")
    return ranges


def _templates(raw: Any) -> dict[str, TemplateOut]:
    return {
        wine: TemplateOut(
            id=template["id"],
            name=template["name"],
            source=template["source"],
            values={key: float(value) for key, value in template["values"].items()},
        )
        for wine, template in raw.items()
    }


def load_bundle(settings: Settings) -> Bundle:
    if settings.mock_mode:
        return Bundle(
            scorer=MockScorer(),
            ranges=_ranges(MOCK_RANGES),
            templates=_templates(MOCK_TEMPLATES),
        )

    path = settings.artifact_dir / "baselines.json"
    if not path.exists():
        raise ArtifactMissingError(
            f"MOCK_MODE=0 but {path} is missing. "
            "Run with MOCK_MODE=1, or have the model owner produce artifacts/ first."
        )
    payload = json.loads(path.read_text(encoding="utf-8"))
    # baselines.json nests ranges per feature; flatten to the wine -> key shape
    # _ranges owns so both mock and artifact modes go through the same check.
    ranges = {
        wine: {feature["key"]: feature["ranges"][wine] for feature in payload["features"]}
        for wine in WINE_TYPES
    }
    return Bundle(
        scorer=ArtifactScorer.load(settings.artifact_dir),
        ranges=_ranges(ranges),
        templates=_templates(payload["baselines"]),
    )
