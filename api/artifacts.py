"""The seam the model layer plugs into.

Nothing in ``api/`` imports an estimator (spec §6.5). This module is the only
place that knows an artifact exists, and it refuses to start rather than guess
if the files are missing.
"""

from __future__ import annotations

import json
from collections.abc import Mapping, Sequence
from pathlib import Path
from typing import Any

from api.schemas import Dataset, Metrics, Uncertainty
from api.vocabulary import FEATURE_KEYS


class ArtifactMissingError(RuntimeError):
    """Raised at startup when ``MOCK_MODE=0`` but the artifacts are absent."""


class ArtifactScorer:
    """Wraps a fitted estimator plus ``model_meta.json`` (spec §5.1)."""

    def __init__(self, estimator: Any, meta: Mapping[str, Any]) -> None:
        self._estimator = estimator
        self._meta = dict(meta)
        self.variant = str(meta["variant"])
        self.model_version = str(meta["model_version"])
        self.metrics = Metrics(**meta["metrics"])
        self.uncertainty = Uncertainty(**meta["uncertainty"])
        self.dataset = Dataset(**meta["dataset"])
        self.modeled_features = tuple(meta["modeled_features"])
        self.readonly_features = tuple(meta.get("readonly_features", ()))
        self._feature_order = tuple(meta.get("feature_order", FEATURE_KEYS))
        # TODO(model): confirm the trained pipeline's expected column order and
        # whether `is_red` is a real input. This default matches spec §5.1.

    @classmethod
    def load(cls, artifact_dir: Path) -> ArtifactScorer:
        meta_path = artifact_dir / "model_meta.json"
        model_path = artifact_dir / "model.joblib"
        missing = [path.name for path in (meta_path, model_path) if not path.exists()]
        if missing:
            raise ArtifactMissingError(
                f"MOCK_MODE=0 but {', '.join(missing)} is missing from {artifact_dir}. "
                "Run with MOCK_MODE=1, or have the model owner produce artifacts/ first."
            )

        try:
            import joblib
        except ImportError as exc:  # pragma: no cover - joblib is a declared dependency
            raise ArtifactMissingError("joblib is required to load model.joblib.") from exc

        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        artifact = joblib.load(model_path)
        if not isinstance(artifact, dict) or "estimator" not in artifact:
            raise ArtifactMissingError(
                "model.joblib is not the app-ready artifact dict from spec 6.5 "
                "(missing 'estimator')."
            )
        return cls(artifact["estimator"], meta)

    def _row(self, wine_type: str, features: Mapping[str, float]) -> list[float]:
        missing = [key for key in FEATURE_KEYS if key not in features]
        if missing:
            raise ValueError(f"Missing feature: {missing[0]}")
        row = [float(features[key]) for key in self._feature_order]
        if "is_red" in self._meta.get("monotonic_cst", {}) or self._meta.get(
            "variant", ""
        ).endswith("is_red"):
            row.append(1.0 if wine_type == "red" else 0.0)
        return row

    def predict_one(self, wine_type: str, features: Mapping[str, float]) -> float:
        return float(self._estimator.predict([self._row(wine_type, features)])[0])

    def predict_many(self, wine_type: str, rows: Sequence[Mapping[str, float]]) -> list[float]:
        if not rows:
            return []
        matrix = [self._row(wine_type, row) for row in rows]
        return [float(value) for value in self._estimator.predict(matrix)]
