import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

from .config import FEATURES, TARGET

DERIVED_FORMULAS = {
    "bound_so2": "total sulfur dioxide - free sulfur dioxide",
    "free_total_ratio": "free sulfur dioxide / total sulfur dioxide",
    "sugar_alcohol_ratio": "residual sugar / alcohol",
    "acid_balance": "fixed acidity - volatile acidity",
}

EXACT_LINEAR = {"bound_so2", "acid_balance"}

PARENTS = {
    "bound_so2": ["total sulfur dioxide", "free sulfur dioxide"],
    "free_total_ratio": ["free sulfur dioxide", "total sulfur dioxide"],
    "sugar_alcohol_ratio": ["residual sugar", "alcohol"],
    "acid_balance": ["fixed acidity", "volatile acidity"],
}


def add_derived_features(frame):
    out = frame.copy()
    out["bound_so2"] = (
        out["total sulfur dioxide"] - out["free sulfur dioxide"]
    )
    out["free_total_ratio"] = (
        out["free sulfur dioxide"] / out["total sulfur dioxide"]
    )
    out["sugar_alcohol_ratio"] = (
        out["residual sugar"] / out["alcohol"]
    )
    out["acid_balance"] = (
        out["fixed acidity"] - out["volatile acidity"]
    )
    return out


def derived_formula_table():
    rows = []
    for feature, formula in DERIVED_FORMULAS.items():
        rows.append({
            "derived_feature": feature,
            "formula": formula,
            "exact_linear_combination": feature in EXACT_LINEAR,
            "note": (
                "Do not add alongside parents"
                if feature in EXACT_LINEAR
                else "Ratio candidate"
            ),
        })
    return pd.DataFrame(rows)


def derived_diagnostics(frame):
    rows = []
    for feature in DERIVED_FORMULAS:
        corr_quality = frame[feature].corr(frame[TARGET])
        parent_corrs = [
            abs(frame[feature].corr(frame[parent]))
            for parent in PARENTS[feature]
        ]
        rows.append({
            "derived_feature": feature,
            "corr_quality": float(corr_quality),
            "max_parent_corr": float(np.nanmax(parent_corrs)),
            "exact_linear_combination": feature in EXACT_LINEAR,
            "note": (
                "Do not add alongside parents"
                if feature in EXACT_LINEAR
                else "Ratio candidate"
            ),
        })
    return pd.DataFrame(rows)


# --- Phase 6 feature-set transformer -------------------------------------

FEATURE_SETS_TREE = [
    "base",
    "free_total_ratio",
    "bound_so2",
    "sugar_alcohol_ratio",
    "acid_balance",
    "both_ratios",
    "all_four",
]

FEATURE_SETS_SVR = [
    "base",
    "free_total_ratio",
    "sugar_alcohol_ratio",
    "both_ratios",
]

LOG1P_OPTIONS = ["none", "all_six", "top_three"]

LOG1P_ALL = [
    "chlorides",
    "sulphates",
    "residual sugar",
    "fixed acidity",
    "free sulfur dioxide",
    "volatile acidity",
]

LOG1P_TOP_THREE = [
    "chlorides",
    "sulphates",
    "residual sugar",
]

FEATURE_SET_DERIVED = {
    "base": [],
    "free_total_ratio": ["free_total_ratio"],
    "bound_so2": ["bound_so2"],
    "sugar_alcohol_ratio": ["sugar_alcohol_ratio"],
    "acid_balance": ["acid_balance"],
    "both_ratios": ["free_total_ratio", "sugar_alcohol_ratio"],
    "all_four": [
        "bound_so2",
        "free_total_ratio",
        "sugar_alcohol_ratio",
        "acid_balance",
    ],
}


class FeatureBuilder(BaseEstimator, TransformerMixin):
    """Select base features plus an optional derived-feature set.

    ``feature_set`` controls which derived columns are appended.
    ``log1p`` applies a monotonic transform to the Phase 4 skew candidates.
    The transform is stateless, so it is safe inside cross-validation.
    """

    def __init__(self, feature_set="base", log1p="none", drop_features=()):
        self.feature_set = feature_set
        self.log1p = log1p
        self.drop_features = drop_features

    def fit(self, X, y=None):
        return self

    def get_feature_names_out(self, input_features=None):
        derived = FEATURE_SET_DERIVED[self.feature_set]
        columns = list(FEATURES) + derived + ["is_red"]
        drop = set(self.drop_features)
        return np.asarray([c for c in columns if c not in drop], dtype=object)

    def transform(self, X):
        out = X.copy()

        out["bound_so2"] = (
            out["total sulfur dioxide"] - out["free sulfur dioxide"]
        )
        out["free_total_ratio"] = (
            out["free sulfur dioxide"] / out["total sulfur dioxide"]
        )
        out["sugar_alcohol_ratio"] = (
            out["residual sugar"] / out["alcohol"]
        )
        out["acid_balance"] = (
            out["fixed acidity"] - out["volatile acidity"]
        )

        if self.log1p == "all_six":
            log_cols = LOG1P_ALL
        elif self.log1p == "top_three":
            log_cols = LOG1P_TOP_THREE
        else:
            log_cols = []

        for column in log_cols:
            out[column] = np.log1p(out[column])

        derived = FEATURE_SET_DERIVED[self.feature_set]
        columns = list(FEATURES) + derived + ["is_red"]
        drop = set(self.drop_features)
        columns = [column for column in columns if column not in drop]
        return out[columns].copy()
