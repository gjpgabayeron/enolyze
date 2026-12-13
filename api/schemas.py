"""Wire-level schema for every JSON payload the app emits (spec §5).

These models are the single source of truth for the contract. ``scripts/export_schemas.py``
writes their JSON Schema to ``schemas/`` and FastAPI's OpenAPI document to
``openapi.json``; CI fails if the committed copies drift from this file.
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

SCHEMA_VERSION = "1.2"


class FeatureRange(BaseModel):
    """Observed and physical bounds for one feature within one wine type.

    ``min``/``max`` are the observed data bounds — leaving them is what
    ``OUT_OF_TRAIN_RANGE`` reports. ``physical_min``/``physical_max`` are the
    wider, conceivable-for-a-wine bounds the slider travels over, so a what-if
    can sit outside the training data but still inside the physical world
    (spec §8.2).
    """

    min: float
    p05: float
    p95: float
    max: float
    physical_min: float
    physical_max: float


class FeatureOut(BaseModel):
    key: str
    label: str
    unit: str
    group: str
    step: float
    decimals: int
    modeled: bool
    ranges: dict[str, FeatureRange] = Field(description="Keyed by wine type.")


class TemplateOut(BaseModel):
    id: str
    name: str
    source: str
    values: dict[str, float] = Field(description="All 11 canonical keys.")


class Metrics(BaseModel):
    rmse: float
    mae: float
    spearman: float
    r2: float
    n_test: int


class Dataset(BaseModel):
    """Provenance for the "About the Model" page (spec §8, course requirement)."""

    name: str
    source: str
    url: str
    license: str
    n_rows_raw: int
    citation: str


class Uncertainty(BaseModel):
    residual_std: float
    band_90: float
    method: str


class BaselinesMeta(BaseModel):
    variant: str
    model_version: str
    metrics: Metrics
    dataset: Dataset
    uncertainty: Uncertainty
    modeled_features: list[str]
    readonly_features: list[str]


class BaselinesResponse(BaseModel):
    schema_version: str
    wine_types: list[str]
    features: list[FeatureOut]
    baselines: dict[str, TemplateOut]
    meta: BaselinesMeta


class HealthResponse(BaseModel):
    status: str
    model_version: str
    variant: str
    mock: bool


class SimulateRequest(BaseModel):
    """Bodies arrive untyped on purpose.

    A ``dict[str, float]`` annotation would let pydantic reject a missing key as
    a generic 422 and hide which contract error to return. Validation of key
    membership, finiteness and vocabulary happens in ``api/simulation.py`` so the
    error codes stay exactly those of spec §5.6.
    """

    wine_type: str
    baseline: dict[str, Any]
    features: dict[str, Any]


class Contribution(BaseModel):
    feature: str
    baseline: float
    current: float
    value_delta: float
    contribution: float
    direction: Literal["up", "down"]


class Band(BaseModel):
    residual_std: float
    band_90: float
    low: float
    high: float
    method: str


class WarningOut(BaseModel):
    code: str
    severity: Literal["warn", "info"]
    message: str
    features: list[str]


class SimulateResponse(BaseModel):
    schema_version: str
    model_version: str
    variant: str
    wine_type: str
    baseline_score: float
    simulated_score: float
    delta: float
    uncertainty: Band
    contributions: list[Contribution]
    interaction_residual: float
    extreme_features: list[str]
    out_of_range_features: list[str]
    warnings: list[WarningOut]


class ErrorDetail(BaseModel):
    code: str
    message: str
    field: str | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
