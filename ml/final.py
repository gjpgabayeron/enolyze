"""Phase 7 feature simplification, diagnostics, and holdout evaluation."""

import json
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import (
    StratifiedKFold,
    cross_validate,
    learning_curve,
    validation_curve,
)
from sklearn.pipeline import Pipeline

from .config import FEATURES, TYPE
from .diagnostics import permutation_importance_cv
from .features import FeatureBuilder
from .metrics import SCORING, evaluate_cv, metrics
from .pipelines import SEED, make_extra_trees
from .screening import EXPERIMENT_COLUMNS
from .splits import quality_band

PHASE = 7
SIMPLIFICATION_BAND = 0.01

FINAL_ET_PARAMS = {
    "n_estimators": 300,
    "min_samples_leaf": 1,
    "max_features": 0.5,
    "max_depth": None,
    "min_samples_split": 2,
}

SIMPLIFICATION_CANDIDATES = {
    "Full": (),
    "Drop density": ("density",),
    "Drop fixed acidity": ("fixed acidity",),
    "Drop free SO2": ("free sulfur dioxide",),
    "Drop density + fixed acidity": ("density", "fixed acidity"),
    "Drop density + free SO2": ("density", "free sulfur dioxide"),
    "Drop fixed acidity + free SO2": ("fixed acidity", "free sulfur dioxide"),
    "Drop all three": (
        "density",
        "fixed acidity",
        "free sulfur dioxide",
    ),
}


def load_final_config(path):
    """Load the frozen Phase 6 config and strip pipeline prefixes."""
    payload = json.loads(Path(path).read_text(encoding="utf-8"))
    params = {
        key.replace("model__", ""): value
        for key, value in payload["params"].items()
        if key.startswith("model__")
    }
    if not params:
        params = dict(FINAL_ET_PARAMS)
    return payload, params


def feature_label(drop_features):
    if not drop_features:
        return "base11+is_red"
    return "base11+is_red minus " + ", ".join(drop_features)


def make_final_pipeline(params=None, drop_features=()):
    params = dict(FINAL_ET_PARAMS if params is None else params)
    return Pipeline(
        [
            (
                "features",
                FeatureBuilder(
                    feature_set="base",
                    log1p="none",
                    drop_features=tuple(drop_features),
                ),
            ),
            ("model", make_extra_trees(**params)),
        ]
    )


def evaluate_simplifications(X_dev, y_dev, folds, params, n_jobs=-1):
    rows = []
    for candidate, drops in SIMPLIFICATION_CANDIDATES.items():
        result = evaluate_cv(
            make_final_pipeline(params, drops),
            X_dev,
            y_dev,
            folds,
            n_jobs=n_jobs,
        )
        rows.append(
            {
                "candidate": candidate,
                "drop_features": "; ".join(drops) if drops else "none",
                "n_features": len(FEATURES) + 1 - len(drops),
                **result,
            }
        )

    out = pd.DataFrame(rows)
    full = out.loc[out["candidate"] == "Full"].iloc[0]
    out["delta_rmse"] = out["rmse_mean"] - full["rmse_mean"]
    out["delta_mae"] = out["mae_mean"] - full["mae_mean"]
    return out.sort_values("rmse_mean").reset_index(drop=True)


def select_simplification(table, band=SIMPLIFICATION_BAND):
    """Keep all features unless a simplification improves RMSE meaningfully.

    A simplification must improve RMSE by at least ``band`` versus the full
    model and must not worsen MAE. Free SO2 is protected by default.
    """
    out = table.copy()
    out["drops_free_so2"] = out["drop_features"].str.contains(
        "free sulfur dioxide",
        regex=False,
    )
    out["eligible"] = (
        (out["delta_rmse"] <= -band) & (out["delta_mae"] <= 0) & (~out["drops_free_so2"])
    )

    eligible = out[out["eligible"]].copy()
    if eligible.empty:
        selected = out.loc[out["candidate"] == "Full"].iloc[0]
    else:
        eligible = eligible.sort_values(
            ["n_features", "rmse_mean"],
            ascending=[True, True],
        )
        selected = eligible.iloc[0]

    out["selected"] = out["candidate"] == selected["candidate"]
    out["note"] = ""
    out.loc[out["drops_free_so2"], "note"] = "sensitivity only; free SO2 kept by default"
    if selected["candidate"] == "Full":
        out.loc[out["candidate"] == "Full", "note"] = (
            "keep all; no candidate improved RMSE by at least 0.01"
        )
    return out, selected


def train_validation_gap(pipeline, X, y, folds, n_jobs=-1):
    result = cross_validate(
        pipeline,
        X,
        y,
        cv=folds,
        scoring=SCORING,
        return_train_score=True,
        n_jobs=n_jobs,
    )

    rows = []
    for metric in ["rmse", "mae", "r2"]:
        train = result[f"train_{metric}"]
        validation = result[f"test_{metric}"]
        if metric in {"rmse", "mae"}:
            train = -train
            validation = -validation
            gap = validation.mean() - train.mean()
        else:
            gap = train.mean() - validation.mean()

        rows.append(
            {
                "metric": metric.upper(),
                "train_mean": float(train.mean()),
                "train_std": float(train.std(ddof=0)),
                "validation_mean": float(validation.mean()),
                "validation_std": float(validation.std(ddof=0)),
                "gap": float(gap),
            }
        )

    return pd.DataFrame(rows)


def learning_curve_data(
    pipeline,
    X,
    y,
    train_sizes=None,
    cv_splits=5,
    n_jobs=-1,
):
    if train_sizes is None:
        train_sizes = np.array([0.2, 0.4, 0.6, 0.8, 1.0])
    cv = StratifiedKFold(
        n_splits=cv_splits,
        shuffle=True,
        random_state=SEED,
    )
    sizes, train_scores, validation_scores = learning_curve(
        pipeline,
        X,
        y,
        cv=cv,
        train_sizes=train_sizes,
        scoring="neg_root_mean_squared_error",
        n_jobs=n_jobs,
        shuffle=True,
        random_state=SEED,
    )

    return pd.DataFrame(
        {
            "train_size": sizes,
            "train_rmse_mean": np.maximum(0.0, -train_scores.mean(axis=1)),
            "train_rmse_std": train_scores.std(axis=1, ddof=0),
            "validation_rmse_mean": -validation_scores.mean(axis=1),
            "validation_rmse_std": validation_scores.std(axis=1, ddof=0),
        }
    )


def validation_curve_data(
    pipeline,
    X,
    y,
    param_name,
    param_range,
    cv_splits=5,
    n_jobs=-1,
):
    cv = StratifiedKFold(
        n_splits=cv_splits,
        shuffle=True,
        random_state=SEED,
    )
    train_scores, validation_scores = validation_curve(
        pipeline,
        X,
        y,
        param_name=param_name,
        param_range=param_range,
        cv=cv,
        scoring="neg_root_mean_squared_error",
        n_jobs=n_jobs,
    )

    return pd.DataFrame(
        {
            "param_value": param_range,
            "train_rmse_mean": np.maximum(0.0, -train_scores.mean(axis=1)),
            "train_rmse_std": train_scores.std(axis=1, ddof=0),
            "validation_rmse_mean": -validation_scores.mean(axis=1),
            "validation_rmse_std": validation_scores.std(axis=1, ddof=0),
        }
    )


def holdout_frame(pipeline, X_hold, y_hold):
    prediction = pipeline.predict(X_hold)
    return pd.DataFrame(
        {
            "actual": y_hold.to_numpy(),
            "predicted": prediction,
            "residual": prediction - y_hold.to_numpy(),
            "type": X_hold[TYPE].to_numpy(),
            "quality_band": quality_band(y_hold).astype(str).to_numpy(),
        }
    )


def holdout_metrics(frame):
    result = metrics(frame["actual"], frame["predicted"])
    result["bias"] = float(frame["residual"].mean())
    result["residual_std"] = float(frame["residual"].std(ddof=0))
    return result


def per_type_metrics(frame):
    rows = []
    for wine_type in ["red", "white"]:
        subset = frame[frame["type"] == wine_type]
        rows.append(
            {
                "type": wine_type,
                "n": len(subset),
                **metrics(subset["actual"], subset["predicted"]),
            }
        )
    return pd.DataFrame(rows)


def per_band_metrics(frame):
    rows = []
    for band, subset in frame.groupby("quality_band", sort=False):
        error = subset["predicted"] - subset["actual"]
        rows.append(
            {
                "quality_band": band,
                "n": len(subset),
                "rmse": float(np.sqrt(np.mean(error**2))),
                "mae": float(np.mean(np.abs(error))),
                "bias": float(np.mean(error)),
            }
        )
    return pd.DataFrame(rows)


def final_permutation_importance(pipeline, X_dev, y_dev, folds, n_repeats=10):
    return permutation_importance_cv(
        pipeline,
        X_dev,
        y_dev,
        folds,
        n_repeats=n_repeats,
    )


def make_phase7_experiment_rows(
    simplification_table,
    selected,
    gap_table,
    holdout_result,
    params,
    timestamp=None,
):
    stamp = timestamp or datetime.now(UTC).isoformat(timespec="seconds")
    rows = []

    def add(row):
        rows.append(
            {
                "run_id": f"p7-{len(rows) + 1:03d}",
                "timestamp": stamp,
                **row,
            }
        )

    for record in simplification_table.itertuples(index=False):
        add(
            {
                "phase": PHASE,
                "stage": "simplification_check",
                "family": "Bagged trees",
                "variant": record.candidate,
                "model": "ExtraTrees",
                "params": json.dumps(
                    {
                        **params,
                        "drop_features": record.drop_features,
                    },
                    sort_keys=True,
                    default=str,
                ),
                "features": feature_label(
                    ()
                    if record.drop_features == "none"
                    else tuple(record.drop_features.split("; "))
                ),
                "n_folds": 25,
                "rmse_mean": record.rmse_mean,
                "rmse_std": record.rmse_std,
                "mae_mean": record.mae_mean,
                "mae_std": record.mae_std,
                "r2_mean": record.r2_mean,
                "r2_std": record.r2_std,
                "delta_vs_best": record.delta_rmse,
                "promoted": bool(record.selected),
                "notes": "25-fold development CV; delta vs full feature set",
            }
        )

    gap_row = gap_table[gap_table["metric"] == "RMSE"].iloc[0]
    add(
        {
            "phase": PHASE,
            "stage": "diagnostic",
            "family": "Bagged trees",
            "variant": "train-vs-validation gap",
            "model": "ExtraTrees",
            "params": json.dumps(params, sort_keys=True, default=str),
            "features": feature_label(
                ()
                if selected["drop_features"] == "none"
                else tuple(selected["drop_features"].split("; "))
            ),
            "n_folds": 25,
            "rmse_mean": gap_row["validation_mean"],
            "rmse_std": gap_row["validation_std"],
            "mae_mean": np.nan,
            "mae_std": np.nan,
            "r2_mean": np.nan,
            "r2_std": np.nan,
            "delta_vs_best": np.nan,
            "promoted": False,
            "notes": (
                f"train RMSE {gap_row['train_mean']:.4f}; "
                f"validation RMSE {gap_row['validation_mean']:.4f}; "
                f"gap {gap_row['gap']:.4f}"
            ),
        }
    )

    add(
        {
            "phase": PHASE,
            "stage": "holdout_eval",
            "family": "Bagged trees",
            "variant": "final model",
            "model": "ExtraTrees",
            "params": json.dumps(params, sort_keys=True, default=str),
            "features": feature_label(
                ()
                if selected["drop_features"] == "none"
                else tuple(selected["drop_features"].split("; "))
            ),
            "n_folds": 1,
            "rmse_mean": holdout_result["rmse"],
            "rmse_std": 0.0,
            "mae_mean": holdout_result["mae"],
            "mae_std": 0.0,
            "r2_mean": holdout_result["r2"],
            "r2_std": 0.0,
            "delta_vs_best": np.nan,
            "promoted": True,
            "notes": "one-shot holdout evaluation; 1,064 rows",
        }
    )

    return pd.DataFrame(rows, columns=EXPERIMENT_COLUMNS)


def write_phase7_experiments(path, frame):
    path = Path(path)
    if path.exists():
        old = pd.read_csv(path)
        old = old[old["phase"] != PHASE]
    else:
        old = pd.DataFrame(columns=EXPERIMENT_COLUMNS)

    merged = pd.concat([old, frame], ignore_index=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    merged.to_csv(path, index=False)
    return merged
