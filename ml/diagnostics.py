import numpy as np
import pandas as pd
from sklearn.base import clone
from sklearn.inspection import partial_dependence, permutation_importance
from sklearn.linear_model import LinearRegression

from .config import FEATURES
from .features import DERIVED_FORMULAS


def vif_table(frame, cols=None):
    cols = list(cols or FEATURES)
    rows = []
    for col in cols:
        others = [c for c in cols if c != col]
        model = LinearRegression().fit(frame[others], frame[col])
        r2 = float(model.score(frame[others], frame[col]))
        vif = float("inf") if r2 >= 1 - 1e-12 else float(1 / (1 - r2))
        rows.append({"feature": col, "r2": r2, "vif": vif})
    return pd.DataFrame(rows).sort_values("vif", ascending=False).reset_index(drop=True)


def permutation_importance_cv(estimator, X, y, folds, n_repeats=10, seed=42):
    rows = []
    for i, (train_idx, test_idx) in enumerate(folds, start=1):
        model = clone(estimator)
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        result = permutation_importance(
            model,
            X.iloc[test_idx],
            y.iloc[test_idx],
            n_repeats=n_repeats,
            random_state=seed,
            scoring="neg_root_mean_squared_error",
        )
        rows.append(pd.Series(result.importances_mean, index=X.columns, name=f"fold_{i}"))
    importance = pd.concat(rows, axis=1)
    return pd.DataFrame(
        {
            "mean": importance.mean(axis=1),
            "std": importance.std(axis=1),
        }
    ).sort_values("mean", ascending=False)


def pdp_directions(estimator, X, features, grid_resolution=20):
    rows = []
    for feature in features:
        result = partial_dependence(
            estimator,
            X,
            [feature],
            grid_resolution=grid_resolution,
            kind="average",
        )
        grid = np.asarray(result["grid_values"][0])
        average = np.asarray(result["average"][0])
        corr = float(np.corrcoef(grid, average)[0, 1]) if len(grid) > 1 else 0.0
        rows.append(
            {
                "feature": feature,
                "direction": "up" if corr >= 0 else "down",
                "grid_min": float(grid.min()),
                "grid_max": float(grid.max()),
                "pred_min": float(average.min()),
                "pred_max": float(average.max()),
            }
        )
    return pd.DataFrame(rows)


def inference_audit():
    rows = [{"feature": feature, "source": "user input", "note": ""} for feature in FEATURES]
    rows += [
        {"feature": feature, "source": "computed", "note": formula}
        for feature, formula in DERIVED_FORMULAS.items()
    ]
    return pd.DataFrame(rows)
