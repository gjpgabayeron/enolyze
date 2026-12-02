"""Canonical feature vocabulary (spec §3).

Frozen contract surface: these keys, labels, units, groups, steps and decimals
do not change without a ``schema_version`` bump. Only the model layer maps a key
to its original UCI column name; nothing else in the app knows about spacing,
capitalisation or the raw CSV headers.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, get_args

WineType = Literal["red", "white"]
Group = Literal["acidity", "protection", "body", "structure"]

WINE_TYPES: tuple[WineType, ...] = get_args(WineType)

#: Display order of the slider sections, top to bottom (spec §8.2).
GROUP_ORDER: tuple[Group, ...] = get_args(Group)

GROUP_LABELS: dict[Group, str] = {
    "acidity": "Acidity",
    "protection": "Protection",
    "body": "Body",
    "structure": "Structure",
}


@dataclass(frozen=True, slots=True)
class FeatureSpec:
    """One user-adjustable chemical parameter."""

    key: str
    label: str
    unit: str
    group: Group
    step: float
    decimals: int
    uci_column: str


#: Declared in ``feature_order`` order: the model's input vector order, which is
#: the UCI column order. The UI re-sorts by :data:`GROUP_ORDER` for display.
FEATURES: tuple[FeatureSpec, ...] = (
    FeatureSpec(
        "fixed_acidity", "Fixed acidity", "g/L tartaric", "acidity", 0.1, 2, "fixed acidity"
    ),
    FeatureSpec(
        "volatile_acidity", "Volatile acidity", "g/L acetic", "acidity", 0.01, 2, "volatile acidity"
    ),
    FeatureSpec("citric_acid", "Citric acid", "g/L", "acidity", 0.01, 2, "citric acid"),
    FeatureSpec("residual_sugar", "Residual sugar", "g/L", "body", 0.1, 1, "residual sugar"),
    FeatureSpec("chlorides", "Chlorides", "g/L", "structure", 0.001, 3, "chlorides"),
    FeatureSpec(
        "free_sulfur_dioxide", "Free SO\u2082", "mg/L", "protection", 1.0, 1, "free sulfur dioxide"
    ),
    FeatureSpec(
        "total_sulfur_dioxide",
        "Total SO\u2082",
        "mg/L",
        "protection",
        1.0,
        1,
        "total sulfur dioxide",
    ),
    FeatureSpec("density", "Density", "g/cm\u00b3", "structure", 0.0001, 5, "density"),
    FeatureSpec("ph", "pH", "\u2014", "acidity", 0.01, 2, "pH"),
    FeatureSpec("sulphates", "Sulphates", "g/L", "protection", 0.01, 2, "sulphates"),
    FeatureSpec("alcohol", "Alcohol", "% vol", "body", 0.1, 1, "alcohol"),
)

FEATURE_BY_KEY: dict[str, FeatureSpec] = {spec.key: spec for spec in FEATURES}

#: Ordered tuple of the 11 canonical keys, in model input order.
FEATURE_KEYS: tuple[str, ...] = tuple(spec.key for spec in FEATURES)


def display_order() -> tuple[FeatureSpec, ...]:
    """Features in the order the sidebar renders them: group, then vocabulary."""
    rank = {group: index for index, group in enumerate(GROUP_ORDER)}
    return tuple(sorted(FEATURES, key=lambda spec: rank[spec.group]))


def decimals_for(key: str) -> int:
    return FEATURE_BY_KEY[key].decimals
