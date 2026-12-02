# "About the Model" data rides on `/api/baselines`, not a fourth endpoint

`/api/baselines` `meta` carries `metrics` and `dataset` (schema `1.1`), so the required
"About the Model" page renders from the same payload as the sliders and the API surface
stays at three endpoints.

**Status:** accepted (2026-12-02)

## Why

The course requires an "About the Model" page (algorithm, dataset source, test
performance) while the spec fixes the API at "three endpoints, nothing else". A fourth
`/api/model` route would be the obvious answer and would break that rule for data that
is already static, model-owned, and shipped alongside the baseline templates. Attaching
it to `meta` keeps one fetch on load and one place where `variant`, `model_version`,
`metrics`, and provenance are guaranteed to agree.

## Consequences

- `schema_version` bumps to `1.1`; any client pinned to `1.0` must be regenerated.
- `metrics` and `dataset` are now part of the contract test surface, so the model
  owner cannot ship an artifact without reporting test performance and provenance.
- The three-endpoint rule is now defensible in the report instead of quietly violated.
