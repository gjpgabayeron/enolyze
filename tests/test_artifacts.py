"""Real artifacts load and reproduce the model owner's sample predictions (spec 6.5)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from api.bundle import load_bundle
from api.config import Settings
from api.mock import MOCK_RANGES, MOCK_TEMPLATES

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


def test_mock_mode_mirrors_the_committed_baselines() -> None:
    """MOCK_MODE=1 is the frontend's dev target, so it must not drift from the file.

    The mock bundle is artifact-free, which means its ranges and templates are a
    copy. This test is what keeps the copy honest: change ``baselines.json`` and
    the suite points at the line to update (spec §5.3).
    """
    payload = json.loads((ROOT / "artifacts" / "baselines.json").read_text(encoding="utf-8"))
    # Only the keys the contract exposes: the artifact also carries track_min /
    # track_max, which nothing reads yet.
    exposed = ("min", "p05", "p95", "max", "physical_min", "physical_max")

    assert sorted(MOCK_RANGES) == payload["wine_types"]
    for feature in payload["features"]:
        for wine in payload["wine_types"]:
            band = feature["ranges"][wine]
            assert {key: band[key] for key in exposed} == {
                key: MOCK_RANGES[wine][feature["key"]][key] for key in exposed
            }, feature["key"]

    for wine, template in payload["baselines"].items():
        assert MOCK_TEMPLATES[wine] == {
            "id": template["id"],
            "name": template["name"],
            "source": template["source"],
            "values": template["values"],
        }
