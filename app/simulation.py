"""Request validation and attribution assembly (spec §5.4).

Everything that decides *what a number means* lives here: key validation, the
one-at-a-time counterfactual, rounding order, and the uncertainty band. The
route only delegates.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from app.errors import ApiError, missing_feature, non_finite, unknown_feature, unknown_wine_type
from app.protocols import Scorer
from app.schemas import (
    SCHEMA_VERSION,
    Band,
    Contribution,
    FeatureRange,
    SimulateResponse,
)
from app.vocabulary import FEATURE_BY_KEY, FEATURE_KEYS, WINE_TYPES, decimals_for
from app.warnings import evaluate


def quantize(value: float, ndigits: int) -> float:
    """Round half up on the decimal repr and normalise ``-0.0`` to ``0.0``.

    Python's ``round`` is banker's rounding (``0.125 -> 0.12``). A waterfall
    whose visible parts disagree with its visible total is exactly the bug §12
    warns about, so half-up is the only rounding this codebase allows.
    """
    quantum = Decimal(1).scaleb(-ndigits)
    return float(Decimal(repr(float(value))).quantize(quantum, rounding=ROUND_HALF_UP)) + 0.0


def validate_wine_type(value: str) -> str:
    if value not in WINE_TYPES:
        raise unknown_wine_type(value)
    return value


def coerce_features(payload: Mapping[str, Any]) -> dict[str, float]:
    """Validate one 11-key map and return it as floats.

    Order matters: an unknown key is reported before a missing one, because a
    body with 11 keys of which one is misspelled is a vocabulary error, not a
    count error (spec §5.6).
    """
    for key in payload:
        if key not in FEATURE_BY_KEY:
            raise unknown_feature(key)

    for key in FEATURE_KEYS:
        if key not in payload:
            raise missing_feature(key)

    coerced: dict[str, float] = {}
    for key in FEATURE_KEYS:
        raw = payload[key]
        # bool is an int subclass; True must not become 1.0.
        if isinstance(raw, bool) or not isinstance(raw, int | float):
            raise non_finite(key)
        value = float(raw)
        if not math.isfinite(value):
            raise non_finite(key)
        coerced[key] = value
    return coerced


def simulate(
    *,
    scorer: Scorer,
    wine_type: str,
    baseline: Mapping[str, float],
    features: Mapping[str, float],
    ranges: Mapping[str, FeatureRange],
) -> SimulateResponse:
    pred_baseline = scorer.predict_one(wine_type, baseline)
    pred_current = scorer.predict_one(wine_type, features)
    delta = quantize(pred_current - pred_baseline, 2)

    changed: list[tuple[str, float]] = []
    for key in FEATURE_KEYS:
        if key in scorer.readonly_features:
            continue
        if features[key] == baseline[key]:
            continue
        probe = dict(baseline)
        probe[key] = features[key]
        changed.append((key, scorer.predict_one(wine_type, probe) - pred_baseline))

    # Sorted here, not in the UI: the waterfall reads top-down and the frontend
    # is forbidden from reordering (spec §5.4).
    changed.sort(key=lambda item: abs(item[1]), reverse=True)

    contributions = [
        Contribution(
            feature=key,
            baseline=baseline[key],
            current=features[key],
            value_delta=quantize(features[key] - baseline[key], decimals_for(key)),
            contribution=quantize(effect, 2),
            direction="up" if effect >= 0 else "down",
        )
        for key, effect in changed
    ]

    # Residual is computed against the *rounded* contributions so that
    # Σ contributions + interaction_residual == delta to the cent.
    interaction_residual = quantize(delta - sum(item.contribution for item in contributions), 2)

    simulated = quantize(pred_current, 2)
    uncertainty = scorer.uncertainty
    band = Band(
        residual_std=uncertainty.residual_std,
        band_90=uncertainty.band_90,
        low=quantize(simulated - uncertainty.band_90, 2),
        high=quantize(simulated + uncertainty.band_90, 2),
        method=uncertainty.method,
    )

    warnings, extreme_features, out_of_range_features = evaluate(features, ranges)

    return SimulateResponse(
        schema_version=SCHEMA_VERSION,
        model_version=scorer.model_version,
        variant=scorer.variant,
        wine_type=wine_type,
        baseline_score=quantize(pred_baseline, 2),
        simulated_score=simulated,
        delta=delta,
        uncertainty=band,
        contributions=contributions,
        interaction_residual=interaction_residual,
        extreme_features=extreme_features,
        out_of_range_features=out_of_range_features,
        warnings=warnings,
    )


def require_body_object(payload: Any) -> Mapping[str, Any]:  # pragma: no cover - pydantic guards
    if not isinstance(payload, Mapping):
        raise ApiError("BAD_REQUEST", "Expected a JSON object.")
    return payload
