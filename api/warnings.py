"""Realism warnings (spec §5.5) as pure functions over plain data.

No HTTP, no scorer, no globals — every rule is testable in isolation, and the
route only assembles the result. Warnings are advisory: they never block a
request and never disable a slider.
"""

from __future__ import annotations

from collections.abc import Mapping

from api.schemas import FeatureRange, WarningOut
from api.vocabulary import FEATURES

# --- Derived-property approximations -----------------------------------------
# TODO(model): replace these hand-set constants with coefficients fitted on the
# cleaned, deduplicated frame and record the fit in ml/README.md. They exist so
# the warning path is exercisable today, not to be physically authoritative.

PH_INTERCEPT = 3.62
PH_SLOPE_FIXED_ACIDITY = -0.055
PH_TOLERANCE = 0.35

DENSITY_INTERCEPT = 1.001
DENSITY_SLOPE_ALCOHOL = -0.0007
DENSITY_SLOPE_SUGAR = 0.0004
DENSITY_TOLERANCE = 0.004

CONFLICT_ALCOHOL_MIN = 12.5
CONFLICT_DENSITY_MIN = 0.998
CONFLICT_SUGAR_MAX = 3.0

_SEVERITY_RANK = {"warn": 0, "info": 1}
_CODE_ORDER = {
    "FREE_SO2_GT_TOTAL": 0,
    "PH_ACIDITY_MISMATCH": 1,
    "DENSITY_COMPOSITION_MISMATCH": 2,
    "ALCOHOL_DENSITY_CONFLICT": 3,
    "OUT_OF_TRAIN_RANGE": 4,
    "EXTREME_TAIL": 5,
}


def expected_ph(fixed_acidity: float) -> float:
    return PH_INTERCEPT + PH_SLOPE_FIXED_ACIDITY * fixed_acidity


def expected_density(alcohol: float, residual_sugar: float) -> float:
    return (
        DENSITY_INTERCEPT + DENSITY_SLOPE_ALCOHOL * alcohol + DENSITY_SLOPE_SUGAR * residual_sugar
    )


def compute_flags(
    features: Mapping[str, float], ranges: Mapping[str, FeatureRange]
) -> tuple[list[str], list[str]]:
    """Return ``(extreme_features, out_of_range_features)``.

    ``extreme`` is the wider bucket (outside p05-p95) and therefore always a
    superset of ``out_of_range`` (outside min-max). Both are computed on every
    request, whether or not a warning object is emitted for them.
    """
    extreme: list[str] = []
    out_of_range: list[str] = []
    for spec in FEATURES:
        band = ranges.get(spec.key)
        if band is None:  # pragma: no cover - the contract guarantees all 11
            continue
        value = features[spec.key]
        if value < band.min or value > band.max:
            out_of_range.append(spec.key)
        if value < band.p05 or value > band.p95:
            extreme.append(spec.key)
    return extreme, out_of_range


def _labels(keys: list[str]) -> str:
    lookup = {spec.key: spec.label for spec in FEATURES}
    return ", ".join(lookup[key] for key in keys)


def evaluate(
    features: Mapping[str, float], ranges: Mapping[str, FeatureRange]
) -> tuple[list[WarningOut], list[str], list[str]]:
    """Run every rule and return ``(warnings, extreme_features, out_of_range_features)``."""
    extreme, out_of_range = compute_flags(features, ranges)
    warnings: list[WarningOut] = []

    free_so2 = features["free_sulfur_dioxide"]
    total_so2 = features["total_sulfur_dioxide"]
    if free_so2 > total_so2:
        warnings.append(
            WarningOut(
                code="FREE_SO2_GT_TOTAL",
                severity="warn",
                message="Free SO\u2082 exceeds total SO\u2082, which is physically impossible.",
                features=["free_sulfur_dioxide", "total_sulfur_dioxide"],
            )
        )

    ph = features["ph"]
    fixed_acidity = features["fixed_acidity"]
    predicted_ph = expected_ph(fixed_acidity)
    if abs(ph - predicted_ph) > PH_TOLERANCE:
        warnings.append(
            WarningOut(
                code="PH_ACIDITY_MISMATCH",
                severity="warn",
                message=(
                    f"pH {ph:.2f} is inconsistent with fixed acidity "
                    f"{fixed_acidity:.1f} g/L (expected about {predicted_ph:.2f})."
                ),
                features=["ph", "fixed_acidity"],
            )
        )

    density = features["density"]
    expected = expected_density(features["alcohol"], features["residual_sugar"])
    if abs(density - expected) > DENSITY_TOLERANCE:
        warnings.append(
            WarningOut(
                code="DENSITY_COMPOSITION_MISMATCH",
                severity="warn",
                message=(
                    f"Density {density:.5f} g/cm\u00b3 is far from the {expected:.5f} "
                    "implied by this alcohol and residual sugar."
                ),
                features=["density", "alcohol", "residual_sugar"],
            )
        )

    if (
        features["alcohol"] >= CONFLICT_ALCOHOL_MIN
        and density >= CONFLICT_DENSITY_MIN
        and features["residual_sugar"] <= CONFLICT_SUGAR_MAX
    ):
        warnings.append(
            WarningOut(
                code="ALCOHOL_DENSITY_CONFLICT",
                severity="warn",
                message=(
                    f"High alcohol ({features['alcohol']:.1f}% vol) with high density "
                    f"({density:.5f} g/cm\u00b3) and low residual sugar "
                    f"({features['residual_sugar']:.1f} g/L) is not a physically consistent wine."
                ),
                features=["alcohol", "density", "residual_sugar"],
            )
        )

    if out_of_range:
        warnings.append(
            WarningOut(
                code="OUT_OF_TRAIN_RANGE",
                severity="warn",
                message=f"Outside the observed training range: {_labels(out_of_range)}.",
                features=list(out_of_range),
            )
        )

    # A feature outside min-max is already reported above; the tail warning only
    # covers values that are unusual but still inside the observed range.
    tail = [key for key in extreme if key not in out_of_range]
    if tail:
        warnings.append(
            WarningOut(
                code="EXTREME_TAIL",
                severity="info",
                message=f"Outside the typical 5th-95th percentile: {_labels(tail)}.",
                features=tail,
            )
        )

    warnings.sort(key=lambda item: (_SEVERITY_RANK[item.severity], _CODE_ORDER[item.code]))
    return warnings, extreme, out_of_range
