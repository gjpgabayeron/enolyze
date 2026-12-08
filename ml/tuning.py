"""Phase 6 nested tuning, feature-set search, and model comparison.

The design is 5 outer folds x 5 inner folds. Feature-set choice and SVR
log1p are treated as part of the inner search, not as post-hoc tests.
"""

import json
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import RandomizedSearchCV, StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR

from .features import (
    FEATURE_SETS_SVR,
    FEATURE_SETS_TREE,
    LOG1P_OPTIONS,
    FeatureBuilder,
)
from .metrics import evaluate_cv, metrics
from .pipelines import SEED, make_extra_trees, make_xgboost
from .screening import EXPERIMENT_COLUMNS
from .splits import strata

PHASE = 6
N_INNER = 5
N_ITER = 30
SELECTION_BAND = 0.01

MODEL_FAMILY = {
    "ET": "Bagged trees",
    "XGB": "Boosting",
    "SVR": "Kernel SVM",
}

MODEL_LABEL = {
    "ET": "ExtraTrees",
    "XGB": "XGBoost",
    "SVR": "SVR",
}

FIVE_C_RMSE = {
    "ET": 0.687986,
    "XGB": 0.699975,
    "SVR": 0.701519,
}

FIVE_C_CONFIGS = {
    "ET": {
        "feature_set": "base",
        "log1p": "none",
        "params": {
            "model__n_estimators": 300,
            "model__min_samples_leaf": 1,
            "model__max_features": 0.5,
            "model__max_depth": None,
            "model__min_samples_split": 2,
        },
    },
    "XGB": {
        "feature_set": "base",
        "log1p": "none",
        "params": {
            "model__n_estimators": 300,
            "model__learning_rate": 0.05,
            "model__max_depth": 3,
            "model__subsample": 0.9,
            "model__colsample_bytree": 0.9,
        },
    },
    "SVR": {
        "feature_set": "base",
        "log1p": "none",
        "params": {
            "model__C": 1.0,
            "model__epsilon": 0.1,
            "model__gamma": "scale",
        },
    },
}


def make_tuning_pipeline(model_name):
    if model_name == "ET":
        return Pipeline(
            [
                ("features", FeatureBuilder()),
                ("model", make_extra_trees()),
            ]
        )
    if model_name == "XGB":
        return Pipeline(
            [
                ("features", FeatureBuilder()),
                ("model", make_xgboost()),
            ]
        )
    if model_name == "SVR":
        return Pipeline(
            [
                ("features", FeatureBuilder()),
                ("scale", StandardScaler()),
                ("model", SVR()),
            ]
        )
    raise ValueError(f"unknown model: {model_name}")


def param_distributions(model_name):
    if model_name == "ET":
        return {
            "features__feature_set": FEATURE_SETS_TREE,
            "model__n_estimators": [300, 500, 800],
            "model__max_features": [0.3, 0.5, 0.7, 1.0],
            "model__min_samples_leaf": [1, 2, 3, 5],
            "model__max_depth": [None, 20, 30],
            "model__min_samples_split": [2, 5, 10],
        }
    if model_name == "XGB":
        return {
            "features__feature_set": FEATURE_SETS_TREE,
            "model__n_estimators": [300, 500, 700],
            "model__learning_rate": [0.03, 0.05, 0.08],
            "model__max_depth": [3, 4, 5],
            "model__subsample": [0.8, 1.0],
            "model__colsample_bytree": [0.7, 1.0],
        }
    if model_name == "SVR":
        return {
            "features__feature_set": FEATURE_SETS_SVR,
            "features__log1p": LOG1P_OPTIONS,
            "model__C": [1.0, 3.0, 10.0, 30.0],
            "model__epsilon": [0.05, 0.1, 0.2],
            "model__gamma": ["scale", 0.01, 0.1],
        }
    raise ValueError(f"unknown model: {model_name}")


def _make_inner_folds(frame, n_splits=N_INNER, seed=SEED):
    cv = StratifiedKFold(
        n_splits=n_splits,
        shuffle=True,
        random_state=seed,
    )
    groups = strata(frame)
    return list(cv.split(np.zeros(len(frame)), groups))


def _make_search(model_name, inner_folds, n_iter=N_ITER, seed=SEED, n_jobs=-1):
    return RandomizedSearchCV(
        estimator=make_tuning_pipeline(model_name),
        param_distributions=param_distributions(model_name),
        n_iter=n_iter,
        scoring="neg_root_mean_squared_error",
        cv=inner_folds,
        random_state=seed,
        n_jobs=n_jobs,
        refit=True,
        verbose=0,
    )


def _json_params(params):
    return json.dumps(params, sort_keys=True, default=str)


def _selected_feature_set(params):
    return params.get("features__feature_set", "base")


def _selected_log1p(params):
    return params.get("features__log1p", "none")


def dev_folds(folds, dev_idx):
    """Convert clean-position folds to development-position folds."""
    position = {int(idx): i for i, idx in enumerate(dev_idx)}
    converted = []
    for train_idx, test_idx in folds:
        converted.append(
            (
                np.array([position[int(i)] for i in train_idx], dtype=int),
                np.array([position[int(i)] for i in test_idx], dtype=int),
            )
        )
    return converted


def nested_evaluate(
    model_name,
    X,
    y,
    clean,
    dev_idx,
    outer_folds,
    all_dev_folds,
    n_iter=N_ITER,
    inner_splits=N_INNER,
    seed=SEED,
    n_jobs=-1,
    progress=True,
):
    """Run 5x5 nested CV and refit the selected config on full development."""
    records = []

    for fold, (train_idx, test_idx) in enumerate(outer_folds, start=1):
        if progress:
            print(f"[{model_name}] outer fold {fold}/{len(outer_folds)}")

        X_train = X.iloc[train_idx].reset_index(drop=True)
        y_train = y.iloc[train_idx].reset_index(drop=True)
        train_frame = clean.iloc[train_idx].reset_index(drop=True)
        inner_folds = _make_inner_folds(
            train_frame,
            n_splits=inner_splits,
            seed=seed + fold,
        )

        search = _make_search(
            model_name,
            inner_folds,
            n_iter=n_iter,
            seed=seed + fold,
            n_jobs=n_jobs,
        )
        search.fit(X_train, y_train)

        prediction = search.best_estimator_.predict(X.iloc[test_idx])
        fold_metrics = metrics(y.iloc[test_idx], prediction)
        best_params = dict(search.best_params_)

        records.append(
            {
                "outer_fold": fold,
                "feature_set": _selected_feature_set(best_params),
                "log1p": _selected_log1p(best_params),
                "inner_rmse": float(-search.best_score_),
                "params_json": _json_params(best_params),
                **fold_metrics,
            }
        )

    fold_frame = pd.DataFrame(records)

    X_dev = X.iloc[dev_idx].reset_index(drop=True)
    y_dev = y.iloc[dev_idx].reset_index(drop=True)
    dev_frame = clean.iloc[dev_idx].reset_index(drop=True)
    inner_folds_full = _make_inner_folds(
        dev_frame,
        n_splits=inner_splits,
        seed=seed,
    )
    final_search = _make_search(
        model_name,
        inner_folds_full,
        n_iter=n_iter,
        seed=seed,
        n_jobs=n_jobs,
    )
    if progress:
        print(f"[{model_name}] final refit on full development")
    final_search.fit(X_dev, y_dev)

    final_params = dict(final_search.best_params_)
    final_pipeline = final_search.best_estimator_
    cv25 = evaluate_cv(
        final_pipeline,
        X_dev,
        y_dev,
        all_dev_folds,
        n_jobs=n_jobs,
    )

    summary = {
        "model": model_name,
        "family": MODEL_FAMILY[model_name],
        "rmse_mean": float(fold_frame["rmse"].mean()),
        "rmse_std": float(fold_frame["rmse"].std(ddof=0)),
        "mae_mean": float(fold_frame["mae"].mean()),
        "mae_std": float(fold_frame["mae"].std(ddof=0)),
        "r2_mean": float(fold_frame["r2"].mean()),
        "r2_std": float(fold_frame["r2"].std(ddof=0)),
        "n_folds": len(fold_frame),
        "feature_set_counts": fold_frame["feature_set"].value_counts().to_dict(),
        "log1p_counts": fold_frame["log1p"].value_counts().to_dict(),
    }

    return {
        "model": model_name,
        "family": MODEL_FAMILY[model_name],
        "fold_records": fold_frame,
        "summary": summary,
        "final_params": final_params,
        "final_feature_set": _selected_feature_set(final_params),
        "final_log1p": _selected_log1p(final_params),
        "final_inner_rmse": float(-final_search.best_score_),
        "final_pipeline": final_pipeline,
        "cv25": cv25,
    }


def evaluate_feature_sets(
    model_name,
    final_params,
    X_dev,
    y_dev,
    folds,
    feature_sets,
    log1p_fixed=None,
    n_jobs=-1,
):
    rows = []
    for feature_set in feature_sets:
        pipeline = make_tuning_pipeline(model_name)
        pipeline.set_params(**final_params)
        pipeline.set_params(features__feature_set=feature_set)
        if log1p_fixed is not None:
            pipeline.set_params(features__log1p=log1p_fixed)

        result = evaluate_cv(pipeline, X_dev, y_dev, folds, n_jobs=n_jobs)
        rows.append(
            {
                "model": model_name,
                "feature_set": feature_set,
                "log1p": log1p_fixed or "none",
                **result,
            }
        )

    out = pd.DataFrame(rows)
    base = out.loc[out["feature_set"] == "base", "rmse_mean"].iloc[0]
    out["delta_vs_base"] = out["rmse_mean"] - base
    return out.sort_values("rmse_mean").reset_index(drop=True)


def evaluate_log1p(
    model_name,
    final_params,
    feature_set,
    X_dev,
    y_dev,
    folds,
    log1p_options=LOG1P_OPTIONS,
    n_jobs=-1,
):
    rows = []
    for option in log1p_options:
        pipeline = make_tuning_pipeline(model_name)
        pipeline.set_params(**final_params)
        pipeline.set_params(
            features__feature_set=feature_set,
            features__log1p=option,
        )
        result = evaluate_cv(pipeline, X_dev, y_dev, folds, n_jobs=n_jobs)
        rows.append(
            {
                "model": model_name,
                "feature_set": feature_set,
                "log1p": option,
                **result,
            }
        )

    out = pd.DataFrame(rows)
    best = out["rmse_mean"].min()
    out["delta_vs_best"] = out["rmse_mean"] - best
    return out.sort_values("rmse_mean").reset_index(drop=True)


def compare_models(results):
    rows = []
    for result in results:
        rows.append(
            {
                "model": result["model"],
                "family": result["family"],
                "feature_set": result["final_feature_set"],
                "log1p": result["final_log1p"],
                **result["summary"],
                "cv25_rmse": result["cv25"]["rmse_mean"],
                "cv25_rmse_std": result["cv25"]["rmse_std"],
            }
        )

    out = pd.DataFrame(rows)
    out["delta_vs_best"] = out["rmse_mean"] - out["rmse_mean"].min()
    out["within_band"] = out["delta_vs_best"] <= SELECTION_BAND
    return out.sort_values("rmse_mean").reset_index(drop=True)


def apply_selection_rule(comparison):
    """Prefer ET when it is within the practical band."""
    et = comparison.loc[comparison["model"] == "ET"]
    if not et.empty and bool(et["within_band"].iloc[0]):
        selected = "ET"
    else:
        selected = comparison.iloc[0]["model"]

    out = comparison.copy()
    out["selected"] = out["model"] == selected
    return out, selected


def evaluate_config(
    model_name,
    params,
    feature_set,
    log1p,
    X_dev,
    y_dev,
    folds,
    n_jobs=-1,
):
    """Evaluate one frozen configuration on the development folds."""
    pipeline = make_tuning_pipeline(model_name)
    pipeline.set_params(**params)
    pipeline.set_params(
        features__feature_set=feature_set,
        features__log1p=log1p,
    )
    return evaluate_cv(pipeline, X_dev, y_dev, folds, n_jobs=n_jobs)


def apply_parsimony(
    selected_model,
    results,
    X_dev,
    y_dev,
    folds,
    n_jobs=-1,
):
    """Retain the 5C champion when tuning does not clear the 0.01 band."""
    selected_result = next(result for result in results if result["model"] == selected_model)
    tuned_rmse = selected_result["summary"]["rmse_mean"]
    five_c_rmse = FIVE_C_RMSE[selected_model]
    gain = five_c_rmse - tuned_rmse
    use_tuned = gain >= SELECTION_BAND

    if use_tuned:
        final = {
            "model": selected_model,
            "family": selected_result["family"],
            "feature_set": selected_result["final_feature_set"],
            "log1p": selected_result["final_log1p"],
            "params": selected_result["final_params"],
            "source": "tuned",
            "cv25": selected_result["cv25"],
        }
    else:
        benchmark = FIVE_C_CONFIGS[selected_model]
        cv25 = evaluate_config(
            selected_model,
            benchmark["params"],
            benchmark["feature_set"],
            benchmark["log1p"],
            X_dev,
            y_dev,
            folds,
            n_jobs=n_jobs,
        )
        final = {
            "model": selected_model,
            "family": selected_result["family"],
            "feature_set": benchmark["feature_set"],
            "log1p": benchmark["log1p"],
            "params": benchmark["params"],
            "source": "5C champion",
            "cv25": cv25,
        }

    final.update(
        {
            "tuned_rmse": tuned_rmse,
            "five_c_rmse": five_c_rmse,
            "gain": gain,
            "use_tuned": use_tuned,
        }
    )
    return final


def write_phase6_experiments(path, frame):
    """Replace Phase 6 rows while preserving earlier phases."""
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


def make_experiment_rows(
    results,
    comparison,
    feature_effects,
    log1p_results,
    parsimony=None,
    timestamp=None,
):
    stamp = timestamp or datetime.now(UTC).isoformat(timespec="seconds")
    rows = []

    def add(row):
        rows.append(
            {
                "run_id": f"p6-{len(rows) + 1:03d}",
                "timestamp": stamp,
                **row,
            }
        )

    # Per-outer-fold selected configurations.
    for result in results:
        for record in result["fold_records"].itertuples(index=False):
            add(
                {
                    "phase": PHASE,
                    "stage": "nested_tuning",
                    "family": result["family"],
                    "variant": MODEL_LABEL[result["model"]],
                    "model": MODEL_LABEL[result["model"]],
                    "params": record.params_json,
                    "features": record.feature_set,
                    "n_folds": 1,
                    "rmse_mean": record.rmse,
                    "rmse_std": 0.0,
                    "mae_mean": record.mae,
                    "mae_std": 0.0,
                    "r2_mean": record.r2,
                    "r2_std": 0.0,
                    "delta_vs_best": np.nan,
                    "promoted": False,
                    "notes": (
                        f"outer fold {record.outer_fold}; 5x5 nested CV; "
                        f"inner RMSE {record.inner_rmse:.4f}; log1p={record.log1p}"
                    ),
                }
            )

    # Final model comparison.
    final_params = {r["model"]: r["final_params"] for r in results}
    for record in comparison.itertuples(index=False):
        add(
            {
                "phase": PHASE,
                "stage": "model_comparison",
                "family": record.family,
                "variant": MODEL_LABEL[record.model],
                "model": MODEL_LABEL[record.model],
                "params": _json_params(final_params[record.model]),
                "features": record.feature_set,
                "n_folds": 5,
                "rmse_mean": record.rmse_mean,
                "rmse_std": record.rmse_std,
                "mae_mean": record.mae_mean,
                "mae_std": record.mae_std,
                "r2_mean": record.r2_mean,
                "r2_std": record.r2_std,
                "delta_vs_best": record.delta_vs_best,
                "promoted": False,
                "notes": (
                    "5x5 nested CV outer estimate; refit on full development"
                    + ("; selected family" if record.selected else "")
                ),
            }
        )

    # Final parsimony decision.
    if parsimony is not None:
        add(
            {
                "phase": PHASE,
                "stage": "parsimony_check",
                "family": parsimony["family"],
                "variant": f"{MODEL_LABEL[parsimony['model']]} final",
                "model": MODEL_LABEL[parsimony["model"]],
                "params": _json_params(
                    {
                        **parsimony["params"],
                        "features__feature_set": parsimony["feature_set"],
                        "features__log1p": parsimony["log1p"],
                    }
                ),
                "features": parsimony["feature_set"],
                "n_folds": 25,
                "rmse_mean": parsimony["cv25"]["rmse_mean"],
                "rmse_std": parsimony["cv25"]["rmse_std"],
                "mae_mean": parsimony["cv25"]["mae_mean"],
                "mae_std": parsimony["cv25"]["mae_std"],
                "r2_mean": parsimony["cv25"]["r2_mean"],
                "r2_std": parsimony["cv25"]["r2_std"],
                "delta_vs_best": np.nan,
                "promoted": True,
                "notes": (
                    f"tuned {parsimony['tuned_rmse']:.4f} vs 5C "
                    f"{parsimony['five_c_rmse']:.4f}; gain {parsimony['gain']:.4f}; "
                    f"retained {parsimony['source']}"
                ),
            }
        )

    # Fixed-config feature-set effects.
    for record in feature_effects.itertuples(index=False):
        logged = {
            key: value
            for key, value in final_params[record.model].items()
            if key not in ("features__feature_set", "features__log1p")
        }
        logged["features__feature_set"] = record.feature_set
        logged["features__log1p"] = record.log1p
        add(
            {
                "phase": PHASE,
                "stage": "feature_test",
                "family": MODEL_FAMILY[record.model],
                "variant": f"{MODEL_LABEL[record.model]} feature set",
                "model": MODEL_LABEL[record.model],
                "params": _json_params(logged),
                "features": record.feature_set,
                "n_folds": 25,
                "rmse_mean": record.rmse_mean,
                "rmse_std": record.rmse_std,
                "mae_mean": record.mae_mean,
                "mae_std": record.mae_std,
                "r2_mean": record.r2_mean,
                "r2_std": record.r2_std,
                "delta_vs_best": record.delta_vs_base,
                "promoted": False,
                "notes": "fixed tuned config; 25 development folds; delta vs base",
            }
        )

    # SVR log1p comparison.
    for record in log1p_results.itertuples(index=False):
        logged = {
            key: value
            for key, value in final_params[record.model].items()
            if key not in ("features__feature_set", "features__log1p")
        }
        logged["features__feature_set"] = record.feature_set
        logged["features__log1p"] = record.log1p
        add(
            {
                "phase": PHASE,
                "stage": "feature_test",
                "family": MODEL_FAMILY[record.model],
                "variant": "SVR log1p",
                "model": MODEL_LABEL[record.model],
                "params": _json_params(logged),
                "features": record.feature_set,
                "n_folds": 25,
                "rmse_mean": record.rmse_mean,
                "rmse_std": record.rmse_std,
                "mae_mean": record.mae_mean,
                "mae_std": record.mae_std,
                "r2_mean": record.r2_mean,
                "r2_std": record.r2_std,
                "delta_vs_best": record.delta_vs_best,
                "promoted": False,
                "notes": "SVR log1p test; fixed tuned config; 25 development folds",
            }
        )

    return pd.DataFrame(rows, columns=EXPERIMENT_COLUMNS)
