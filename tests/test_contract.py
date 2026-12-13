"""The contract's own tests: shapes, schema conformance, endpoint surface."""

from __future__ import annotations

import json
from dataclasses import replace
from pathlib import Path

import jsonschema
import pytest
from fastapi.testclient import TestClient

import api.main as main_module
from api.config import settings
from api.main import app

ROOT = Path(__file__).resolve().parent.parent


def committed_schema(name: str) -> dict:
    return json.loads((ROOT / "schemas" / f"{name}.schema.json").read_text(encoding="utf-8"))


def test_health(client: TestClient) -> None:
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    # The suite runs in both modes; health must report the mode the app loaded,
    # not a hardcoded mock flag (CI exercises MOCK_MODE=0 as well).
    assert body["mock"] is settings.mock_mode
    assert body["variant"]
    jsonschema.validate(body, committed_schema("health"))


def test_exactly_three_endpoints() -> None:
    paths = set(app.openapi()["paths"])
    assert paths == {"/api/health", "/api/baselines", "/api/simulate"}


def test_baselines_matches_committed_schema(client: TestClient) -> None:
    response = client.get("/api/baselines")
    assert response.status_code == 200
    jsonschema.validate(response.json(), committed_schema("baselines"))


def test_baselines_is_enough_to_render_the_ui(client: TestClient) -> None:
    body = client.get("/api/baselines").json()

    assert body["schema_version"] == "1.2"
    assert body["wine_types"] == ["red", "white"]
    assert len(body["features"]) == 11

    groups = [feature["group"] for feature in body["features"]]
    assert groups == sorted(groups, key=["acidity", "protection", "body", "structure"].index)

    for feature in body["features"]:
        for wine in ("red", "white"):
            band = feature["ranges"][wine]
            assert band["min"] <= band["p05"] < band["p95"] <= band["max"], feature["key"]
            # The slider travels the physical range, so it has to contain the data.
            assert band["physical_min"] <= band["min"], feature["key"]
            assert band["physical_max"] >= band["max"], feature["key"]

    for wine in ("red", "white"):
        template = body["baselines"][wine]
        assert len(template["values"]) == 11
        assert template["source"] == "balance_centered_real_row"

    meta = body["meta"]
    assert meta["metrics"]["rmse"] > 0
    assert meta["dataset"]["citation"]
    assert meta["dataset"]["url"].startswith("https://")
    assert meta["metrics"]["n_test"] > 0


def test_unknown_path_is_a_contract_error(client: TestClient) -> None:
    response = client.get("/api/nope")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "BAD_REQUEST"


def test_api_routes_are_not_swallowed_by_the_spa_mount(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / "index.html").write_text("<html></html>", encoding="utf-8")
    monkeypatch.setattr(
        main_module, "settings", replace(main_module.settings, web_dist_dir=tmp_path)
    )

    with TestClient(main_module.create_app()) as client:
        assert client.get("/api/health").status_code == 200
        assert client.get("/api/nope").status_code == 404
        # Wrong method on a real route must be 405, not a static 404.
        assert client.get("/api/simulate").status_code == 405


def test_simulator_deep_link_serves_the_spa(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / "index.html").write_text('<!doctype html><div id="root"></div>', encoding="utf-8")
    monkeypatch.setattr(
        main_module, "settings", replace(main_module.settings, web_dist_dir=tmp_path)
    )

    with TestClient(main_module.create_app()) as client:
        # /simulator is its own page, so the static mount has to hand back the
        # SPA shell instead of a 404. Rest of the app still 404s.
        response = client.get("/simulator")
        assert response.status_code == 200
        assert 'id="root"' in response.text
        assert client.get("/nope").status_code == 404


@pytest.mark.parametrize("name", ["baselines", "simulate", "health", "error"])
def test_committed_schemas_exist(name: str) -> None:
    assert committed_schema(name)["type"] == "object"
