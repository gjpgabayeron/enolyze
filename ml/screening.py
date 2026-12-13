"""Phase 5 family and variant screening.

Only development folds are evaluated here. The holdout is never touched.
Phase 5A freezes the family band at 0.01. Phase 5B expands the promoted
families but does not yet select a single representative per family.
"""

import json
from datetime import UTC, datetime
from functools import partial
from pathlib import Path

import pandas as pd

from .metrics import evaluate_cv
from .pipelines import (
    make_adaboost,
    make_dummy,
    make_extra_trees,
    make_gradient_boosting,
    make_knn,
    make_lasso,
    make_linear,
    make_nusvr,
    make_random_forest,
    make_ridge,
    make_svr,
    make_tree,
    make_xgboost,
)

FEATURE_LABEL = "base11+is_red"
PROMOTION_BAND = 0.01

EXPERIMENT_COLUMNS = [
    "run_id",
    "timestamp",
    "phase",
    "stage",
    "family",
    "variant",
    "model",
    "params",
    "features",
    "n_folds",
    "rmse_mean",
    "rmse_std",
    "mae_mean",
    "mae_std",
    "r2_mean",
    "r2_std",
    "delta_vs_best",
    "promoted",
    "notes",
]

PREPROCESSING = {
    "Dummy": "none",
    "Linear": "StandardScaler",
    "kNN": "StandardScaler",
    "Single tree": "none",
    "Bagged trees": "none",
    "Boosting": "none",
    "Kernel SVM": "StandardScaler",
}


# --- Phase 5A family grid ------------------------------------------------

FAMILY_SCREEN = {
    "Dummy": [
        ("mean", make_dummy, {}),
    ],
    "Linear": [
        ("OLS", make_linear, {}),
        ("Ridge alpha=1", partial(make_ridge, alpha=1.0), {"alpha": 1.0}),
        ("Lasso alpha=0.001", partial(make_lasso, alpha=0.001), {"alpha": 0.001}),
    ],
    "kNN": [
        (
            "k=15 uniform",
            partial(make_knn, n_neighbors=15),
            {"n_neighbors": 15, "weights": "uniform"},
        ),
        (
            "k=35 uniform",
            partial(make_knn, n_neighbors=35),
            {"n_neighbors": 35, "weights": "uniform"},
        ),
        (
            "k=15 distance",
            partial(make_knn, n_neighbors=15, weights="distance"),
            {"n_neighbors": 15, "weights": "distance"},
        ),
    ],
    "Single tree": [
        (
            "depth=6 leaf=5",
            partial(make_tree, max_depth=6, min_samples_leaf=5),
            {"max_depth": 6, "min_samples_leaf": 5},
        ),
        (
            "depth=12 leaf=3",
            partial(make_tree, max_depth=12, min_samples_leaf=3),
            {"max_depth": 12, "min_samples_leaf": 3},
        ),
        (
            "depth=None leaf=10",
            partial(make_tree, max_depth=None, min_samples_leaf=10),
            {"max_depth": None, "min_samples_leaf": 10},
        ),
    ],
    "Bagged trees": [
        (
            "RF leaf=1",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=1),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 1.0},
        ),
        (
            "RF leaf=3 mf=0.5",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=3, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 3, "max_features": 0.5},
        ),
        (
            "ET leaf=1",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=1),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 1.0},
        ),
    ],
    "Boosting": [
        (
            "GB 200 lr=.05 d=2",
            partial(make_gradient_boosting, n_estimators=200, learning_rate=0.05, max_depth=2),
            {"n_estimators": 200, "learning_rate": 0.05, "max_depth": 2},
        ),
        (
            "Ada 200 lr=.05 d=3",
            partial(make_adaboost, n_estimators=200, learning_rate=0.05, max_depth=3),
            {"n_estimators": 200, "learning_rate": 0.05, "max_depth": 3},
        ),
        (
            "XGB 300 lr=.05 d=3",
            partial(make_xgboost, n_estimators=300, learning_rate=0.05, max_depth=3),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 3},
        ),
    ],
    "Kernel SVM": [
        (
            "SVR C=3 eps=.1",
            partial(make_svr, C=3.0, epsilon=0.1),
            {"C": 3.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "SVR C=10 eps=.1",
            partial(make_svr, C=10.0, epsilon=0.1),
            {"C": 10.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "NuSVR nu=.5 C=3",
            partial(make_nusvr, nu=0.5, C=3.0),
            {"nu": 0.5, "C": 3.0, "kernel": "rbf"},
        ),
    ],
}


# --- Phase 5B variant grids ----------------------------------------------
# Fixed before running. No configs are added after seeing results.

VARIANT_SCREEN = {
    "Bagged trees": [
        (
            "RF leaf=1 mf=0.5",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=1, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 0.5},
        ),
        (
            "RF leaf=1 mf=1.0",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=1, max_features=1.0),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 1.0},
        ),
        (
            "RF leaf=3 mf=0.5",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=3, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 3, "max_features": 0.5},
        ),
        (
            "RF leaf=5 mf=0.5",
            partial(make_random_forest, n_estimators=300, min_samples_leaf=5, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 5, "max_features": 0.5},
        ),
        (
            "ET leaf=1 mf=0.5",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=1, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 0.5},
        ),
        (
            "ET leaf=1 mf=1.0",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=1, max_features=1.0),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 1.0},
        ),
        (
            "ET leaf=3 mf=0.5",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=3, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 3, "max_features": 0.5},
        ),
        (
            "ET leaf=5 mf=0.5",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=5, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 5, "max_features": 0.5},
        ),
    ],
    "Boosting": [
        (
            "XGB 300 lr=.05 d=3",
            partial(make_xgboost, n_estimators=300, learning_rate=0.05, max_depth=3),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 3},
        ),
        (
            "XGB 400 lr=.05 d=3",
            partial(make_xgboost, n_estimators=400, learning_rate=0.05, max_depth=3),
            {"n_estimators": 400, "learning_rate": 0.05, "max_depth": 3},
        ),
        (
            "XGB 700 lr=.03 d=4",
            partial(make_xgboost, n_estimators=700, learning_rate=0.03, max_depth=4),
            {"n_estimators": 700, "learning_rate": 0.03, "max_depth": 4},
        ),
        (
            "XGB 400 lr=.05 d=5",
            partial(make_xgboost, n_estimators=400, learning_rate=0.05, max_depth=5),
            {"n_estimators": 400, "learning_rate": 0.05, "max_depth": 5},
        ),
        (
            "GB 300 lr=.05 d=2",
            partial(make_gradient_boosting, n_estimators=300, learning_rate=0.05, max_depth=2),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 2},
        ),
        (
            "GB 300 lr=.05 d=3",
            partial(make_gradient_boosting, n_estimators=300, learning_rate=0.05, max_depth=3),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 3},
        ),
        (
            "GB 500 lr=.03 d=2",
            partial(make_gradient_boosting, n_estimators=500, learning_rate=0.03, max_depth=2),
            {"n_estimators": 500, "learning_rate": 0.03, "max_depth": 2},
        ),
        (
            "Ada 300 lr=.05 d=3",
            partial(make_adaboost, n_estimators=300, learning_rate=0.05, max_depth=3),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 3},
        ),
        (
            "Ada 500 lr=.03 d=4",
            partial(make_adaboost, n_estimators=500, learning_rate=0.03, max_depth=4),
            {"n_estimators": 500, "learning_rate": 0.03, "max_depth": 4},
        ),
    ],
    "Kernel SVM": [
        (
            "SVR C=1 eps=.1",
            partial(make_svr, C=1.0, epsilon=0.1),
            {"C": 1.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "SVR C=3 eps=.1",
            partial(make_svr, C=3.0, epsilon=0.1),
            {"C": 3.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "SVR C=10 eps=.1",
            partial(make_svr, C=10.0, epsilon=0.1),
            {"C": 10.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "SVR C=30 eps=.1",
            partial(make_svr, C=30.0, epsilon=0.1),
            {"C": 30.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
        (
            "SVR C=10 eps=.05",
            partial(make_svr, C=10.0, epsilon=0.05),
            {"C": 10.0, "epsilon": 0.05, "kernel": "rbf"},
        ),
        (
            "SVR C=10 eps=.2",
            partial(make_svr, C=10.0, epsilon=0.2),
            {"C": 10.0, "epsilon": 0.2, "kernel": "rbf"},
        ),
        (
            "NuSVR nu=.3 C=3",
            partial(make_nusvr, nu=0.3, C=3.0),
            {"nu": 0.3, "C": 3.0, "kernel": "rbf"},
        ),
        (
            "NuSVR nu=.5 C=3",
            partial(make_nusvr, nu=0.5, C=3.0),
            {"nu": 0.5, "C": 3.0, "kernel": "rbf"},
        ),
        (
            "NuSVR nu=.7 C=3",
            partial(make_nusvr, nu=0.7, C=3.0),
            {"nu": 0.7, "C": 3.0, "kernel": "rbf"},
        ),
    ],
}


# --- Phase 5C confirmation grid ------------------------------------------
# Plan A: one family champion per promoted family. No runner-up switch.

CONFIRMATION_SCREEN = {
    "Bagged trees": [
        (
            "ET leaf=1 mf=0.5",
            partial(make_extra_trees, n_estimators=300, min_samples_leaf=1, max_features=0.5),
            {"n_estimators": 300, "min_samples_leaf": 1, "max_features": 0.5},
        ),
    ],
    "Kernel SVM": [
        (
            "SVR C=1 eps=.1",
            partial(make_svr, C=1.0, epsilon=0.1),
            {"C": 1.0, "epsilon": 0.1, "kernel": "rbf"},
        ),
    ],
    "Boosting": [
        (
            "XGB 300 lr=.05 d=3",
            partial(make_xgboost, n_estimators=300, learning_rate=0.05, max_depth=3),
            {"n_estimators": 300, "learning_rate": 0.05, "max_depth": 3},
        ),
    ],
}


def family_grid_table():
    """Compact documentation of the exact configs tested in 5A."""
    rows = []
    for family, specs in FAMILY_SCREEN.items():
        rows.append(
            {
                "family": family,
                "variants": "; ".join(spec[0] for spec in specs),
                "preprocessing": PREPROCESSING[family],
            }
        )
    return pd.DataFrame(rows)


def variant_grid_table():
    """Compact documentation of the exact configs tested in 5B."""
    rows = []
    for family, specs in VARIANT_SCREEN.items():
        rows.append(
            {
                "family": family,
                "variants": "; ".join(spec[0] for spec in specs),
                "count": len(specs),
                "preprocessing": PREPROCESSING[family],
            }
        )
    return pd.DataFrame(rows)


# --- Screening ------------------------------------------------------------


def _run_specs(family, specs, X, y, folds, n_jobs=-1):
    rows = []
    for variant, builder, params in specs:
        result = evaluate_cv(builder(), X, y, folds, n_jobs=n_jobs)
        rows.append(
            {
                "family": family,
                "variant": variant,
                "params": json.dumps(params, sort_keys=True),
                **result,
            }
        )
    return rows


def screen_families(X, y, folds, n_jobs=-1):
    """Evaluate the small representative grid for every family."""
    rows = []
    for family, specs in FAMILY_SCREEN.items():
        rows.extend(_run_specs(family, specs, X, y, folds, n_jobs=n_jobs))
    out = pd.DataFrame(rows)
    out["delta_vs_best"] = out["rmse_mean"] - out["rmse_mean"].min()
    return out.sort_values("rmse_mean").reset_index(drop=True)


def family_summary(results):
    """Best config per family, ranked, with the frozen 0.01 promotion rule."""
    best_idx = results.groupby("family")["rmse_mean"].idxmin()
    summary = results.loc[best_idx].copy()
    summary["delta_vs_best"] = summary["rmse_mean"] - summary["rmse_mean"].min()
    summary["promoted"] = (summary["delta_vs_best"] <= PROMOTION_BAND) & (
        summary["family"] != "Dummy"
    )
    return summary.sort_values("rmse_mean").reset_index(drop=True)


def promote_families(summary):
    return summary.loc[summary["promoted"], "family"].tolist()


def mark_family_promotions(results, summary):
    """Mark the family representative that advanced to 5B."""
    promoted = set(
        zip(
            summary.loc[summary["promoted"], "family"],
            summary.loc[summary["promoted"], "variant"],
            strict=False,
        )
    )
    out = results.copy()
    out["promoted"] = [
        (family, variant) in promoted
        for family, variant in zip(out["family"], out["variant"], strict=False)
    ]
    out["notes"] = [
        "reference only"
        if family == "Dummy"
        else (
            f"promoted family at band {PROMOTION_BAND}"
            if promoted_flag
            else f"not promoted at band {PROMOTION_BAND}"
        )
        for family, promoted_flag in zip(out["family"], out["promoted"], strict=False)
    ]
    return out


def screen_variants(families, X, y, folds, n_jobs=-1):
    """Evaluate the wider grid for the promoted families only.

    No representative is selected here. The table keeps every variant and
    adds within-family ranking so the selection rule can be chosen later.
    """
    rows = []
    for family in families:
        rows.extend(_run_specs(family, VARIANT_SCREEN[family], X, y, folds, n_jobs=n_jobs))
    out = pd.DataFrame(rows)
    out["delta_vs_best"] = out["rmse_mean"] - out["rmse_mean"].min()
    out["delta_vs_family_best"] = out.groupby("family")["rmse_mean"].transform(
        lambda values: values - values.min()
    )
    out["rank_in_family"] = out.groupby("family")["rmse_mean"].rank(method="first").astype(int)
    order = {family: i for i, family in enumerate(families)}
    out["_order"] = out["family"].map(order)
    return out.sort_values(["_order", "rmse_mean"]).drop(columns="_order").reset_index(drop=True)


def screen_confirmation(X, y, folds, n_jobs=-1):
    """Confirm the Plan A family champions on all development folds.

    All three rows are family champions and advance to Phase 6. The
    ``within_band`` flag is diagnostic only and does not drop a champion.
    """
    rows = []
    for family, specs in CONFIRMATION_SCREEN.items():
        rows.extend(_run_specs(family, specs, X, y, folds, n_jobs=n_jobs))
    out = pd.DataFrame(rows)
    out["delta_vs_best"] = out["rmse_mean"] - out["rmse_mean"].min()
    out["within_band"] = out["delta_vs_best"] <= PROMOTION_BAND
    out["promoted"] = True
    out["notes"] = [
        f"family champion; {'within' if within else 'outside'} {PROMOTION_BAND} of 5C best"
        for within in out["within_band"]
    ]
    return out.sort_values("rmse_mean").reset_index(drop=True)


# --- Experiment log -------------------------------------------------------


def to_experiments(results, stage, phase=5, n_folds=None, timestamp=None):
    """Convert a screening result table into experiments.csv rows.

    ``promoted`` is whatever the results table provides. 5A marks promoted
    families; 5B leaves it empty because the representative is not chosen yet.
    """
    stamp = timestamp or datetime.now(UTC).isoformat(timespec="seconds")
    stage_code = {
        "family_screen": "a",
        "variant_screen": "b",
        "confirmation_screen": "c",
    }[stage]
    prefix = f"p{phase}{stage_code}"
    rows = []
    for i, row in enumerate(results.itertuples(index=False), start=1):
        promoted = getattr(row, "promoted", None)
        notes = getattr(row, "notes", "")
        if row.family == "Dummy":
            notes = "reference only"
        rows.append(
            {
                "run_id": f"{prefix}-{i:03d}",
                "timestamp": stamp,
                "phase": phase,
                "stage": stage,
                "family": row.family,
                "variant": row.variant,
                "model": row.family,
                "params": row.params,
                "features": FEATURE_LABEL,
                "n_folds": n_folds,
                "rmse_mean": row.rmse_mean,
                "rmse_std": row.rmse_std,
                "mae_mean": row.mae_mean,
                "mae_std": row.mae_std,
                "r2_mean": row.r2_mean,
                "r2_std": row.r2_std,
                "delta_vs_best": row.delta_vs_best,
                "promoted": promoted,
                "notes": notes,
            }
        )
    return pd.DataFrame(rows, columns=EXPERIMENT_COLUMNS)


def write_experiments(path, frame):
    """Write this stage's rows, replacing earlier rows for the same stage."""
    path = Path(path)
    phase = frame["phase"].iloc[0]
    stage = frame["stage"].iloc[0]
    if path.exists():
        old = pd.read_csv(path)
        keep = ~((old["phase"] == phase) & (old["stage"] == stage))
        old = old[keep]
    else:
        old = pd.DataFrame(columns=EXPERIMENT_COLUMNS)
    merged = pd.concat([old, frame], ignore_index=True)
    path.parent.mkdir(parents=True, exist_ok=True)
    merged.to_csv(path, index=False)
    return merged
