import numpy as np
import pandas as pd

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
