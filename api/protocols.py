"""Boundary between the HTTP layer and whatever scores a wine.

The backend never touches an estimator (spec §6.5); it only sees this protocol.
Today the only implementation is :class:`api.mock.MockScorer`; the model owner
adds an artifact-backed one without changing a single route.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import Protocol, runtime_checkable

from api.schemas import Dataset, Metrics, Uncertainty


@runtime_checkable
class Scorer(Protocol):
    variant: str
    model_version: str
    metrics: Metrics
    dataset: Dataset
    uncertainty: Uncertainty
    modeled_features: tuple[str, ...]
    readonly_features: tuple[str, ...]

    def predict_one(self, wine_type: str, features: Mapping[str, float]) -> float:
        """Return a raw score for one wine. Rounding is the caller's job."""
        ...

    def predict_many(self, wine_type: str, rows: Sequence[Mapping[str, float]]) -> list[float]:
        """Return raw scores for several wines of the same type."""
        ...
