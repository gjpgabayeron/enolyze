from __future__ import annotations

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.mock import MOCK_TEMPLATES


@pytest.fixture(scope="session")
def client() -> Iterator[TestClient]:
    # The context manager triggers the lifespan hook, which loads the bundle.
    with TestClient(create_app()) as test_client:
        yield test_client


def template(wine: str) -> dict[str, float]:
    values = MOCK_TEMPLATES[wine]["values"]
    assert isinstance(values, dict)
    return {key: float(value) for key, value in values.items()}
