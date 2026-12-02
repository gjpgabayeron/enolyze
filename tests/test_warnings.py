"""Every warning code fires, and every warning code stays quiet (spec §5.5)."""

from __future__ import annotations

from app.mock import MOCK_RANGES, MOCK_TEMPLATES
from app.schemas import FeatureRange
from app.warnings import evaluate


def ranges(wine: str = "red") -> dict[str, FeatureRange]:
    return {key: FeatureRange(**band) for key, band in MOCK_RANGES[wine].items()}


def template(wine: str = "red") -> dict[str, float]:
    values = MOCK_TEMPLATES[wine]["values"]
    assert isinstance(values, dict)
    return {key: float(value) for key, value in values.items()}


def codes(features: dict[str, float], wine: str = "red") -> list[str]:
    warnings, _, _ = evaluate(features, ranges(wine))
    return [warning.code for warning in warnings]


def test_representative_templates_are_quiet() -> None:
    # Loading a baseline must never greet the user with a wall of warnings.
    assert codes(template("red")) == []
    assert codes(template("white"), wine="white") == []


def test_free_so2_above_total() -> None:
    features = template()
    features["free_sulfur_dioxide"] = 50.0
    features["total_sulfur_dioxide"] = 40.0

    warnings, _, _ = evaluate(features, ranges())

    free_so2 = next(item for item in warnings if item.code == "FREE_SO2_GT_TOTAL")
    assert free_so2.severity == "warn"
    assert free_so2.features == ["free_sulfur_dioxide", "total_sulfur_dioxide"]


def test_ph_inconsistent_with_acidity() -> None:
    features = template()
    features["ph"] = 4.2

    assert "PH_ACIDITY_MISMATCH" in codes(features)


def test_density_inconsistent_with_composition() -> None:
    features = template()
    features["density"] = 1.02

    assert "DENSITY_COMPOSITION_MISMATCH" in codes(features)


def test_alcohol_density_conflict() -> None:
    features = template()
    features["alcohol"] = 13.5
    features["density"] = 0.999
    features["residual_sugar"] = 1.0

    assert "ALCOHOL_DENSITY_CONFLICT" in codes(features)


def test_extreme_tail_is_info_and_separate_from_out_of_range() -> None:
    features = template()
    features["alcohol"] = 8.6  # inside min-max, outside p05-p95

    warnings, extreme, out_of_range = evaluate(features, ranges())

    tail = next(item for item in warnings if item.code == "EXTREME_TAIL")
    assert tail.severity == "info"
    assert "alcohol" in extreme
    assert "alcohol" not in out_of_range


def test_out_of_range_is_warn() -> None:
    features = template()
    features["alcohol"] = 15.5  # above the observed max of 14.9

    warnings, extreme, out_of_range = evaluate(features, ranges())

    assert "OUT_OF_TRAIN_RANGE" in [item.code for item in warnings]
    assert "alcohol" in out_of_range
    assert "alcohol" in extreme


def test_warn_sorts_before_info() -> None:
    features = template()
    features["alcohol"] = 15.5  # out of range -> warn
    features["ph"] = 4.2  # mismatch -> warn, also a tail

    warnings, _, _ = evaluate(features, ranges())
    severities = [item.severity for item in warnings]

    assert severities == sorted(severities, key=["warn", "info"].index)


def test_flags_are_computed_even_without_warnings() -> None:
    features = template()
    features["alcohol"] = 8.6  # tail only, but always reported in the arrays

    _, extreme, out_of_range = evaluate(features, ranges())

    assert extreme == ["alcohol"]
    assert out_of_range == []
