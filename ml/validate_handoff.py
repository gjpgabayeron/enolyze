"""Validate the app-compatible joblib artifact and sample payloads."""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "artifacts"


def main():
    artifact = joblib.load(ART / "model.joblib")
    model_meta = json.loads((ART / "model_meta.json").read_text(encoding="utf-8"))
    baselines = json.loads((ART / "baselines.json").read_text(encoding="utf-8"))
    samples = json.loads((ART / "sample_payloads.json").read_text(encoding="utf-8"))

    assert isinstance(artifact, dict), "model.joblib must be a dict"
    required = {
        "estimator",
        "model",
        "feature_order",
        "api_feature_order",
        "wine_type_flag",
        "trained_rows",
        "sklearn_version",
    }
    assert required.issubset(artifact), f"missing artifact keys: {required - set(artifact)}"
    assert artifact["feature_order"] == list(artifact["feature_order"])
    assert len(artifact["api_feature_order"]) == 11
    assert artifact["wine_type_flag"] == "is_red"
    assert model_meta["baselines_version"] == baselines["baselines_version"]
    assert set(model_meta["modeled_features"]) == set(artifact["api_feature_order"])
    assert model_meta["readonly_features"] == []
    assert model_meta["monotonic_cst"] == {}

    estimator = artifact["estimator"]
    api_to_model = dict(zip(artifact["api_feature_order"], artifact["feature_order"][:11]))

    for sample in samples:
        row = {
            api_to_model[key]: sample["features"][key]
            for key in artifact["api_feature_order"]
        }
        row["is_red"] = 1 if sample["wine_type"] == "red" else 0
        frame = pd.DataFrame([row])[artifact["feature_order"]]
        prediction = float(estimator.predict(frame)[0])
        expected = float(sample["expected_predicted_quality"])
        tolerance = float(sample.get("tolerance", 1e-6))
        if not np.isclose(prediction, expected, atol=tolerance, rtol=0):
            raise AssertionError(
                f"{sample['name']}: prediction {prediction} != expected {expected}"
            )
        print(f"{sample['name']}: {prediction:.6f}")

    print("handoff validation: ok")
    print("model version:", model_meta["model_version"])
    print("variant:", model_meta["variant"])
    print("baselines version:", model_meta["baselines_version"])


if __name__ == "__main__":
    main()
