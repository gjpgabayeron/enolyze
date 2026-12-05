import numpy as np
import pandas as pd
from sklearn.model_selection import cross_validate

SCORING = {
    "rmse": "neg_root_mean_squared_error",
    "mae": "neg_mean_absolute_error",
    "r2": "r2",
}


def metrics(y_true, y_pred):
    err = np.asarray(y_pred) - np.asarray(y_true)
    return {
        "rmse": float(np.sqrt(np.mean(err ** 2))),
        "mae": float(np.mean(np.abs(err))),
        "r2": float(
            1 - np.sum(err ** 2) / np.sum((np.asarray(y_true) - np.mean(y_true)) ** 2)
        ),
    }


def evaluate_cv(estimator, X, y, folds, n_jobs=-1):
    result = cross_validate(
        estimator,
        X,
        y,
        cv=folds,
        scoring=SCORING,
        n_jobs=n_jobs,
    )
    rmse = -result["test_rmse"]
    mae = -result["test_mae"]
    r2 = result["test_r2"]
    return {
        "rmse_mean": float(rmse.mean()),
        "rmse_std": float(rmse.std()),
        "mae_mean": float(mae.mean()),
        "mae_std": float(mae.std()),
        "r2_mean": float(r2.mean()),
        "r2_std": float(r2.std()),
    }


def metrics_table(rows):
    return pd.DataFrame(rows)
