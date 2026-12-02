"""Deterministic, artifact-free scorer used until the real model ships (spec §7).

Deviation from the letter of §7 ("hash the input vector") is deliberate: a hash
makes every slider move a random jump, which hides exactly the bugs the mock is
supposed to expose (waterfall additivity, debounce, band rendering). This
surrogate is just as deterministic but *smooth*, so deltas behave like a model's
deltas and the attribution maths can be exercised end to end.

The weights are hand-set priors from §6.7 (alcohol up, volatile acidity down,
density down), not fitted values. Nothing here may be read as a result.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence

from api.schemas import Dataset, Metrics, Uncertainty
from api.vocabulary import FEATURE_KEYS, WINE_TYPES

MOCK_VARIANT = "mock_linear_surrogate"
MOCK_MODEL_VERSION = "mock-2026-12-02"
MOCK_SCHEMA_NOTE = "Deterministic surrogate; not a fitted model."

#: Linear surrogate coefficients, applied to (value - centre).
_WEIGHTS: tuple[tuple[str, float, float], ...] = (
    ("fixed_acidity", 0.12, 7.0),
    ("volatile_acidity", -1.10, 0.32),
    ("citric_acid", 0.06, 0.30),
    ("residual_sugar", 0.010, 4.0),
    ("chlorides", -2.60, 0.055),
    ("free_sulfur_dioxide", 0.0025, 25.0),
    ("total_sulfur_dioxide", 0.0006, 100.0),
    ("density", -120.0, 0.9945),
    ("ph", 0.10, 3.25),
    ("sulphates", 0.28, 0.55),
    ("alcohol", 0.26, 10.3),
)
_INTERCEPT = 5.85

MOCK_UNCERTAINTY = Uncertainty(residual_std=0.66, band_90=1.09, method="global_residual_std")

MOCK_METRICS = Metrics(rmse=0.65, mae=0.51, spearman=0.62, r2=0.31, n_test=1046)

MOCK_DATASET = Dataset(
    name="Wine Quality (UCI)",
    source="UCI Machine Learning Repository",
    url="https://archive.ics.uci.edu/dataset/186/wine+quality",
    license="CC BY 4.0",
    n_rows_raw=6497,
    citation=(
        "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). "
        "Modeling wine preferences by data mining from physicochemical properties. "
        "Decision Support Systems, 47(4), 547-553. https://doi.org/10.1016/j.dss.2009.05.016"
    ),
)

#: Placeholder bounds so the UI can render before the model exists. The model
#: layer overwrites these with observed percentiles in ``artifacts/baselines.json``.
MOCK_RANGES: dict[str, dict[str, dict[str, float]]] = {
    "red": {
        "fixed_acidity": {"min": 4.6, "p05": 6.7, "p95": 8.9, "max": 15.9},
        "volatile_acidity": {"min": 0.12, "p05": 0.28, "p95": 0.73, "max": 1.58},
        "citric_acid": {"min": 0.0, "p05": 0.0, "p95": 0.66, "max": 1.0},
        "residual_sugar": {"min": 0.9, "p05": 1.2, "p95": 3.4, "max": 15.5},
        "chlorides": {"min": 0.012, "p05": 0.06, "p95": 0.1, "max": 0.611},
        "free_sulfur_dioxide": {"min": 1.0, "p05": 4.0, "p95": 26.0, "max": 72.0},
        "total_sulfur_dioxide": {"min": 6.0, "p05": 13.0, "p95": 91.0, "max": 289.0},
        "density": {"min": 0.99007, "p05": 0.99234, "p95": 0.99914, "max": 1.00369},
        "ph": {"min": 2.74, "p05": 2.98, "p95": 3.51, "max": 4.01},
        "sulphates": {"min": 0.33, "p05": 0.43, "p95": 0.76, "max": 2.0},
        "alcohol": {"min": 8.4, "p05": 9.0, "p95": 12.4, "max": 14.9},
    },
    "white": {
        "fixed_acidity": {"min": 3.8, "p05": 5.7, "p95": 8.1, "max": 14.2},
        "volatile_acidity": {"min": 0.08, "p05": 0.16, "p95": 0.41, "max": 1.1},
        "citric_acid": {"min": 0.0, "p05": 0.0, "p95": 0.63, "max": 1.66},
        "residual_sugar": {"min": 0.6, "p05": 0.9, "p95": 8.0, "max": 65.8},
        "chlorides": {"min": 0.009, "p05": 0.026, "p95": 0.067, "max": 0.346},
        "free_sulfur_dioxide": {"min": 2.0, "p05": 9.0, "p95": 92.0, "max": 289.0},
        "total_sulfur_dioxide": {"min": 9.0, "p05": 33.0, "p95": 244.0, "max": 440.0},
        "density": {"min": 0.98711, "p05": 0.98874, "p95": 0.9963, "max": 1.03898},
        "ph": {"min": 2.72, "p05": 2.88, "p95": 3.38, "max": 3.82},
        "sulphates": {"min": 0.22, "p05": 0.32, "p95": 0.6, "max": 1.08},
        "alcohol": {"min": 8.0, "p05": 8.5, "p95": 12.9, "max": 14.2},
    },
}

MOCK_TEMPLATES: dict[str, dict[str, object]] = {
    "red": {
        "id": "typical_red",
        "name": "Typical Vinho Verde Red",
        "source": "representative_row",
        "values": {
            "fixed_acidity": 7.9,
            "volatile_acidity": 0.52,
            "citric_acid": 0.26,
            "residual_sugar": 2.2,
            "chlorides": 0.079,
            "free_sulfur_dioxide": 14.0,
            "total_sulfur_dioxide": 38.0,
            "density": 0.99675,
            "ph": 3.31,
            "sulphates": 0.62,
            "alcohol": 10.2,
        },
    },
    "white": {
        "id": "typical_white",
        "name": "Typical Vinho Verde White",
        "source": "representative_row",
        "values": {
            "fixed_acidity": 6.8,
            "volatile_acidity": 0.26,
            "citric_acid": 0.32,
            "residual_sugar": 5.2,
            "chlorides": 0.043,
            "free_sulfur_dioxide": 34.0,
            "total_sulfur_dioxide": 134.0,
            "density": 0.99374,
            "ph": 3.18,
            "sulphates": 0.47,
            "alcohol": 10.4,
        },
    },
}


class MockScorer:
    """Smooth deterministic surrogate implementing :class:`api.protocols.Scorer`."""

    variant = MOCK_VARIANT
    model_version = MOCK_MODEL_VERSION
    metrics = MOCK_METRICS
    dataset = MOCK_DATASET
    uncertainty = MOCK_UNCERTAINTY
    modeled_features: tuple[str, ...] = FEATURE_KEYS
    readonly_features: tuple[str, ...] = ()

    def predict_one(self, wine_type: str, features: Mapping[str, float]) -> float:
        if wine_type not in WINE_TYPES:  # pragma: no cover - guarded by caller
            raise ValueError(f"unknown wine_type: {wine_type!r}")
        if set(features) != set(FEATURE_KEYS):
            raise ValueError("MockScorer requires all 11 canonical features.")
        score = _INTERCEPT
        for key, weight, centre in _WEIGHTS:
            score += weight * (float(features[key]) - centre)
        return score

    def predict_many(self, wine_type: str, rows: Sequence[Mapping[str, float]]) -> list[float]:
        return [self.predict_one(wine_type, row) for row in rows]
