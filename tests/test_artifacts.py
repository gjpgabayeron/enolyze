"""Real artifacts load and reproduce the model owner's sample predictions (spec 6.5)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from api.bundle import load_bundle
from api.config import Settings

ROOT = Path(__file__).resolve().parent.parent


def test_real_artifacts_score_the_sample_payloads(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MOCK_MODE", "0")
    bundle = load_bundle(Settings.from_env())

    samples = json.loads((ROOT / "artifacts" / "sample_payloads.json").read_text(encoding="utf-8"))

    assert bundle.scorer.variant == "pooled_is_red"
    assert len(bundle.ranges["red"]) == 11
    for sample in samples:
        prediction = bundle.scorer.predict_one(sample["wine_type"], sample["features"])
        assert prediction == pytest.approx(
            sample["expected_predicted_quality"], abs=sample["tolerance"]
        )
