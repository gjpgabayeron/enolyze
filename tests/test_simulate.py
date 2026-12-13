"""Attribution maths and error codes for POST /api/simulate (spec §5.4, §5.6)."""

from __future__ import annotations

import json

import pytest
from fastapi.testclient import TestClient

from api.simulation import quantize
from tests.conftest import template


def post(
    client: TestClient, baseline: dict[str, float], features: dict[str, float], wine: str = "red"
):
    return client.post(
        "/api/simulate",
        json={"wine_type": wine, "baseline": baseline, "features": features},
    )


def test_unchanged_baseline_is_a_no_op(client: TestClient) -> None:
    baseline = template("red")
    body = post(client, baseline, dict(baseline)).json()

    assert body["delta"] == 0
    assert body["contributions"] == []
    assert body["interaction_residual"] == 0
    assert body["baseline_score"] == body["simulated_score"]


def test_one_change_yields_one_contribution(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["alcohol"] = round(features["alcohol"] + 1.0, 1)

    body = post(client, baseline, features).json()

    assert len(body["contributions"]) == 1
    assert body["contributions"][0]["feature"] == "alcohol"
    assert body["delta"] > 0


def test_k_changes_yield_k_contributions_that_sum_to_delta(client: TestClient) -> None:
    baseline = template("white")
    features = dict(baseline)
    features["alcohol"] = 12.0
    features["ph"] = 3.3
    features["volatile_acidity"] = 0.2

    body = post(client, baseline, features, wine="white").json()

    assert len(body["contributions"]) == 3
    total = sum(item["contribution"] for item in body["contributions"])
    assert total + body["interaction_residual"] == pytest.approx(body["delta"], abs=1e-9)


def test_contributions_are_sorted_by_magnitude(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["alcohol"] = 11.5
    features["ph"] = 3.9
    features["chlorides"] = 0.15

    body = post(client, baseline, features).json()
    magnitudes = [abs(item["contribution"]) for item in body["contributions"]]

    assert magnitudes == sorted(magnitudes, reverse=True)


def test_direction_follows_the_effect_not_the_value_delta(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["volatile_acidity"] = round(features["volatile_acidity"] - 0.2, 2)

    contribution = post(client, baseline, features).json()["contributions"][0]

    assert contribution["value_delta"] < 0
    assert contribution["contribution"] > 0
    assert contribution["direction"] == "up"


def test_numbers_are_rounded_server_side(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["alcohol"] = 11.37
    features["volatile_acidity"] = 0.441

    body = post(client, baseline, features).json()

    for item in body["contributions"]:
        assert round(item["contribution"], 2) == item["contribution"]
    for key in ("baseline_score", "simulated_score", "delta"):
        assert round(body[key], 2) == body[key]
    # value_delta carries the feature's own precision.
    by_feature = {item["feature"]: item for item in body["contributions"]}
    assert round(by_feature["alcohol"]["value_delta"], 1) == by_feature["alcohol"]["value_delta"]


def test_unknown_feature(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["sugar"] = 3.0

    response = post(client, baseline, features)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "UNKNOWN_FEATURE"
    assert response.json()["error"]["field"] == "sugar"


def test_missing_feature(client: TestClient) -> None:
    baseline = template("red")
    incomplete = dict(baseline)
    del incomplete["density"]

    response = post(client, baseline, incomplete)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "MISSING_FEATURE"
    assert response.json()["error"]["field"] == "density"


def test_unknown_wine_type(client: TestClient) -> None:
    baseline = template("red")
    response = post(client, baseline, dict(baseline), wine="rosé")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "UNKNOWN_WINE_TYPE"


def test_non_finite_from_a_string(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["alcohol"] = "lots"

    response = post(client, baseline, features)

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "NON_FINITE"


def test_non_finite_from_float(client: TestClient) -> None:
    baseline = template("red")
    features = dict(baseline)
    features["alcohol"] = float("nan")

    response = client.post(
        "/api/simulate",
        content=json.dumps({"wine_type": "red", "baseline": baseline, "features": features}),
        headers={"content-type": "application/json"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "NON_FINITE"


def test_schema_error_when_the_body_is_wrong(client: TestClient) -> None:
    response = client.post("/api/simulate", json={"baseline": {}, "features": {}})

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "SCHEMA"


def test_malformed_json_is_a_bad_request(client: TestClient) -> None:
    response = client.post(
        "/api/simulate",
        content='{"wine_type": "red",',
        headers={"content-type": "application/json"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "BAD_REQUEST"


def test_band_surrounds_the_simulated_score(client: TestClient) -> None:
    baseline = template("white")
    features = dict(baseline)
    features["alcohol"] = 11.0

    body = post(client, baseline, features, wine="white").json()
    band = body["uncertainty"]

    # Band edges are contract values and are rounded to two decimals like the
    # score, so the identity holds on the rounded result (spec §5.4).
    assert band["low"] == quantize(body["simulated_score"] - band["band_90"], 2)
    assert band["high"] == quantize(body["simulated_score"] + band["band_90"], 2)
    assert band["method"] == "global_residual_std"
