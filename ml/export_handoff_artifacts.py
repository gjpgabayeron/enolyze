"""Build the app-compatible joblib artifact and contract metadata.

This script is model-owned. It writes:

    enolyze/artifacts/model.joblib
    enolyze/artifacts/model_meta.json
    enolyze/artifacts/baselines.json
    enolyze/artifacts/sample_payloads.json

The app expects a dict artifact, not a bare sklearn estimator.
"""

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn

from ml.baseline_selection import select_balanced_baseline
from ml.config import FEATURES, TARGET, TYPE
from ml.data import load_clean
from ml.final import load_final_config, make_final_pipeline
from ml.metrics import metrics
from ml.pipelines import make_extra_trees
from ml.splits import make_holdout

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "artifacts"
DATA = ROOT / "data"

API_TO_MODEL = {
    "fixed_acidity": "fixed acidity",
    "volatile_acidity": "volatile acidity",
    "citric_acid": "citric acid",
    "residual_sugar": "residual sugar",
    "chlorides": "chlorides",
    "free_sulfur_dioxide": "free sulfur dioxide",
    "total_sulfur_dioxide": "total sulfur dioxide",
    "density": "density",
    "ph": "pH",
    "sulphates": "sulphates",
    "alcohol": "alcohol",
}
API_FEATURE_ORDER = list(API_TO_MODEL)
MODEL_FEATURE_ORDER = [*FEATURES, "is_red"]


def content_hash(payload):
    text = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def main():
    clean = load_clean(DATA)
    dev_idx, hold_idx = make_holdout(clean)

    X = clean[[*FEATURES, "is_red"]]
    y = clean[TARGET]
    X_dev = X.iloc[dev_idx].reset_index(drop=True)
    y_dev = y.iloc[dev_idx].reset_index(drop=True)
    hold_frame = clean.iloc[hold_idx].reset_index(drop=True)
    hold_X = hold_frame[MODEL_FEATURE_ORDER]
    y_hold = hold_frame[TARGET]

    _payload, params = load_final_config(ART / "phase6_shortlist.json")

    # Verify that a direct 12-column estimator matches the Phase 7 pipeline.
    pipeline = make_final_pipeline(params)
    pipeline.fit(X_dev, y_dev)
    direct_dev = make_extra_trees(**params)
    direct_dev.fit(X_dev, y_dev)
    pipeline_pred = pipeline.predict(hold_X)
    direct_pred = direct_dev.predict(hold_X)
    max_diff = float(np.max(np.abs(pipeline_pred - direct_pred)))
    if max_diff > 1e-10:
        raise RuntimeError(f"direct/pipeline parity failed: max diff {max_diff}")
    print(f"parity max absolute difference: {max_diff:.3e}")

    # Final reported metrics come from the Phase 7 holdout evaluation.
    holdout_metrics = metrics(y_hold, pipeline_pred)
    spearman = float(pd.Series(y_hold).corr(pd.Series(pipeline_pred), method="spearman"))
    residual = np.asarray(pipeline_pred) - np.asarray(y_hold)
    residual_std = float(np.std(residual, ddof=0))
    band_90 = float(1.645 * residual_std)
    print("holdout metrics:", {k: round(v, 6) for k, v in holdout_metrics.items()})
    print(
        "spearman:",
        round(spearman, 6),
        "residual_std:",
        round(residual_std, 6),
        "band_90:",
        round(band_90, 6),
    )

    # Deployment artifact: refit the direct estimator on all cleaned rows.
    deployed = make_extra_trees(**params)
    deployed.fit(X, y)
    trained_rows = len(clean)
    print("trained_rows:", trained_rows)

    artifact = {
        "estimator": deployed,
        "model": "ExtraTrees",
        "feature_order": MODEL_FEATURE_ORDER,
        "api_feature_order": API_FEATURE_ORDER,
        "wine_type_flag": "is_red",
        "trained_rows": trained_rows,
        "sklearn_version": sklearn.__version__,
    }
    model_path = ART / "model.joblib"
    joblib.dump(artifact, model_path, compress=3)
    print("wrote:", model_path, f"({model_path.stat().st_size / 1e6:.2f} MB)")

    # Baselines: keep the static features/ranges, but select real baseline wines
    # whose slider behaviour is balanced (see ml/baseline_selection.py). If the
    # baseline sits on a local maximum, almost every slider move looks worse.
    baselines = json.loads((ART / "baselines.json").read_text(encoding="utf-8"))
    ranges_by_model = {API_TO_MODEL[item["key"]]: item["ranges"] for item in baselines["features"]}
    selections = {}
    for wine_type in baselines["wine_types"]:
        ranges_model = {feature: ranges_by_model[feature][wine_type] for feature in FEATURES}
        choice = select_balanced_baseline(
            clean[clean[TYPE] == wine_type],
            deployed,
            ranges_model,
            wine_type,
        )
        selections[wine_type] = choice

        entry = baselines["baselines"][wine_type]
        entry["values"] = choice["values"]
        entry["source"] = "balance_centered_real_row"
        entry["reference_quality"] = choice["reference_quality"]

        print(
            f"{wine_type} baseline: pred={choice['predicted_quality']:.3f} "
            f"below_p05p95={100 * choice['below_baseline_p05p95']:.1f}% "
            f"below_minmax={100 * choice['below_baseline_minmax']:.1f}% "
            f"(eligible={choice['n_eligible']})"
        )

    static_payload = {
        "schema_version": baselines["schema_version"],
        "wine_types": baselines["wine_types"],
        "features": baselines["features"],
        "baselines": baselines["baselines"],
    }
    baselines_version = content_hash(static_payload)
    baselines["baselines_version"] = baselines_version
    baselines["meta"] = {
        "stage": "phase7_final",
        "baselines_version": baselines_version,
        "range_source": "deduplicated data",
        "review_basis": "dataset-derived high-tail ranges",
        "margin_fraction": 0.1,
        "baseline_selection": {
            "rule": (
                "real rows with predicted score in [5.8, 6.2] and all features "
                "within p05-p95; minimize |below_p05p95 - 0.5| + "
                "0.3*|below_minmax - 0.5|"
            ),
            **{
                wine_type: {
                    "predicted_quality": round(selections[wine_type]["predicted_quality"], 6),
                    "below_baseline_p05p95": round(
                        selections[wine_type]["below_baseline_p05p95"], 6
                    ),
                    "below_baseline_minmax": round(
                        selections[wine_type]["below_baseline_minmax"], 6
                    ),
                    "n_eligible": selections[wine_type]["n_eligible"],
                }
                for wine_type in baselines["wine_types"]
            },
        },
        "note": (
            "Ranges and baselines only. modeled/readonly and model metrics are "
            "merged from model_meta.json by the API."
        ),
    }
    (ART / "baselines.json").write_text(
        json.dumps(baselines, indent=2),
        encoding="utf-8",
    )
    print("baselines_version:", baselines_version)

    model_version = datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
    model_meta = {
        "schema_version": "1.1",
        "model_version": model_version,
        "variant": "pooled_is_red",
        "target": "quality",
        "target_units": "UCI quality points",
        "feature_order": API_FEATURE_ORDER,
        "metrics": {
            "rmse": float(holdout_metrics["rmse"]),
            "mae": float(holdout_metrics["mae"]),
            "spearman": spearman,
            "r2": float(holdout_metrics["r2"]),
            "n_test": len(hold_idx),
        },
        "dataset": {
            "name": "Wine Quality (UCI)",
            "source": "UCI Machine Learning Repository",
            "url": "https://archive.ics.uci.edu/dataset/186/wine+quality",
            "license": "CC BY 4.0",
            "n_rows_raw": 6497,
            "n_rows_clean": len(clean),
            "n_development": len(dev_idx),
            "n_holdout": len(hold_idx),
            "citation": (
                "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). "
                "Modeling wine preferences by data mining from physicochemical "
                "properties. Decision Support Systems, 47(4), 547-553. "
                "https://doi.org/10.1016/j.dss.2009.05.016"
            ),
        },
        "uncertainty": {
            "residual_std": residual_std,
            "band_90": band_90,
            "method": "global_residual_std",
        },
        "monotonic_cst": {},
        "modeled_features": API_FEATURE_ORDER,
        "readonly_features": [],
        "baselines_version": baselines_version,
    }
    (ART / "model_meta.json").write_text(
        json.dumps(model_meta, indent=2),
        encoding="utf-8",
    )
    print("wrote:", ART / "model_meta.json")

    # Sample payloads use API keys and expected predictions from the deployed artifact.
    samples = []
    for wine_type in ["red", "white"]:
        baseline = baselines["baselines"][wine_type]["values"]
        api_features = {api_key: float(baseline[api_key]) for api_key in API_FEATURE_ORDER}
        row = pd.DataFrame(
            [
                {
                    **{
                        model_key: api_features[api_key]
                        for api_key, model_key in API_TO_MODEL.items()
                    },
                    "is_red": 1 if wine_type == "red" else 0,
                }
            ]
        )[MODEL_FEATURE_ORDER]
        expected = float(deployed.predict(row)[0])
        samples.append(
            {
                "name": f"typical_{wine_type}",
                "wine_type": wine_type,
                "features": api_features,
                "expected_predicted_quality": expected,
                "tolerance": 1e-6,
            }
        )
        print(f"{wine_type} baseline prediction: {expected:.6f}")

    (ART / "sample_payloads.json").write_text(
        json.dumps(samples, indent=2),
        encoding="utf-8",
    )
    print("wrote:", ART / "sample_payloads.json")


if __name__ == "__main__":
    main()
