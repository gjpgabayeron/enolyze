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

#: The same ranges and baselines the shipped artifacts carry, copied here so
#: ``MOCK_MODE=1`` (the frontend's dev target and the contract fixture) renders
#: the real slider bounds instead of stale placeholders. ``tests/test_artifacts``
#: fails if this copy drifts from ``artifacts/baselines.json``.
MOCK_RANGES: dict[str, dict[str, dict[str, float]]] = {
    "red": {
        "fixed_acidity": {
            "min": 4.6,
            "p05": 6.1,
            "p95": 11.71,
            "max": 15.9,
            "physical_min": 0.0,
            "physical_max": 25.0,
        },
        "volatile_acidity": {
            "min": 0.12,
            "p05": 0.27,
            "p95": 0.8505,
            "max": 1.58,
            "physical_min": 0.0,
            "physical_max": 3.0,
        },
        "citric_acid": {
            "min": 0.0,
            "p05": 0.0,
            "p95": 0.6,
            "max": 1.0,
            "physical_min": 0.0,
            "physical_max": 5.0,
        },
        "residual_sugar": {
            "min": 0.9,
            "p05": 1.6,
            "p95": 4.8,
            "max": 15.5,
            "physical_min": 0.0,
            "physical_max": 200.0,
        },
        "chlorides": {
            "min": 0.012,
            "p05": 0.053,
            "p95": 0.1376,
            "max": 0.611,
            "physical_min": 0.0,
            "physical_max": 2.0,
        },
        "free_sulfur_dioxide": {
            "min": 1.0,
            "p05": 4.0,
            "p95": 35.0,
            "max": 72.0,
            "physical_min": 0.0,
            "physical_max": 600.0,
        },
        "total_sulfur_dioxide": {
            "min": 6.0,
            "p05": 11.0,
            "p95": 113.0,
            "max": 289.0,
            "physical_min": 0.0,
            "physical_max": 600.0,
        },
        "density": {
            "min": 0.99007,
            "p05": 0.993569,
            "p95": 0.9998,
            "max": 1.00369,
            "physical_min": 0.95,
            "physical_max": 1.15,
        },
        "ph": {
            "min": 2.74,
            "p05": 3.06,
            "p95": 3.57,
            "max": 4.01,
            "physical_min": 2.0,
            "physical_max": 5.0,
        },
        "sulphates": {
            "min": 0.33,
            "p05": 0.47,
            "p95": 0.94,
            "max": 2.0,
            "physical_min": 0.0,
            "physical_max": 5.0,
        },
        "alcohol": {
            "min": 8.4,
            "p05": 9.2,
            "p95": 12.5,
            "max": 14.9,
            "physical_min": 0.0,
            "physical_max": 25.0,
        },
    },
    "white": {
        "fixed_acidity": {
            "min": 3.8,
            "p05": 5.6,
            "p95": 8.3,
            "max": 14.2,
            "physical_min": 0.0,
            "physical_max": 25.0,
        },
        "volatile_acidity": {
            "min": 0.08,
            "p05": 0.15,
            "p95": 0.46,
            "max": 1.1,
            "physical_min": 0.0,
            "physical_max": 3.0,
        },
        "citric_acid": {
            "min": 0.0,
            "p05": 0.17,
            "p95": 0.53,
            "max": 1.66,
            "physical_min": 0.0,
            "physical_max": 5.0,
        },
        "residual_sugar": {
            "min": 0.6,
            "p05": 1.1,
            "p95": 15.2,
            "max": 65.8,
            "physical_min": 0.0,
            "physical_max": 200.0,
        },
        "chlorides": {
            "min": 0.009,
            "p05": 0.027,
            "p95": 0.069,
            "max": 0.346,
            "physical_min": 0.0,
            "physical_max": 2.0,
        },
        "free_sulfur_dioxide": {
            "min": 2.0,
            "p05": 11.0,
            "p95": 63.0,
            "max": 289.0,
            "physical_min": 0.0,
            "physical_max": 600.0,
        },
        "total_sulfur_dioxide": {
            "min": 9.0,
            "p05": 73.0,
            "p95": 212.0,
            "max": 440.0,
            "physical_min": 0.0,
            "physical_max": 600.0,
        },
        "density": {
            "min": 0.98711,
            "p05": 0.98961,
            "p95": 0.9986,
            "max": 1.03898,
            "physical_min": 0.95,
            "physical_max": 1.15,
        },
        "ph": {
            "min": 2.72,
            "p05": 2.96,
            "p95": 3.46,
            "max": 3.82,
            "physical_min": 2.0,
            "physical_max": 5.0,
        },
        "sulphates": {
            "min": 0.22,
            "p05": 0.34,
            "p95": 0.7,
            "max": 1.08,
            "physical_min": 0.0,
            "physical_max": 5.0,
        },
        "alcohol": {
            "min": 8.0,
            "p05": 8.9,
            "p95": 12.8,
            "max": 14.2,
            "physical_min": 0.0,
            "physical_max": 25.0,
        },
    },
}

MOCK_TEMPLATES: dict[str, dict[str, object]] = {
    "red": {
        "id": "typical_red",
        "name": "Typical Vinho Verde Red",
        "source": "balance_centered_real_row",
        "values": {
            "fixed_acidity": 6.9,
            "volatile_acidity": 0.51,
            "citric_acid": 0.23,
            "residual_sugar": 2.0,
            "chlorides": 0.072,
            "free_sulfur_dioxide": 13.0,
            "total_sulfur_dioxide": 22.0,
            "density": 0.99438,
            "ph": 3.4,
            "sulphates": 0.84,
            "alcohol": 11.2,
        },
    },
    "white": {
        "id": "typical_white",
        "name": "Typical Vinho Verde White",
        "source": "balance_centered_real_row",
        "values": {
            "fixed_acidity": 7.2,
            "volatile_acidity": 0.21,
            "citric_acid": 0.31,
            "residual_sugar": 10.5,
            "chlorides": 0.035,
            "free_sulfur_dioxide": 36.0,
            "total_sulfur_dioxide": 122.0,
            "density": 0.99478,
            "ph": 3.12,
            "sulphates": 0.4,
            "alcohol": 10.6,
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
