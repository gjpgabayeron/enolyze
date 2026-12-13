# SPEC — Wine Chemistry "What-If" Score Simulator

- **Project:** CS105 Final Project
- **Status:** v1.0 — contract freeze
- **Owner of model:** Joseph Mikaeli Jalandoni
- **Backend:** Vince Omar Rondael
- **Frontend:** Geger John Paul Gabayeron
- **Docs:** Joseph Mikaeli Jalandoni, Vince Omar Rondael, Geger John Paul Gabayeron

> **Source of truth:** this file + the generated `model_meta.json`. If a decision is not written here, it does not exist yet — flag it, do not decide it alone.

### Companion documents

| Doc | Purpose |
| --- | --- |
| `PROJECT_PLAN.md` | Product framing, blending design (§9, penciled) |
| `DATA_ANALYSIS_WORKFLOW.md` | Statistical hygiene, phases 0–8, decision table |
| `MODEL_PIPELINES.md` | Candidate estimators / preprocessing recipes |
| `EDA_REPORT.md` | Phase 1 findings, concrete numbers |

## Contents

1. [Scope](#1-scope)
2. [Ownership & boundaries](#2-ownership--boundaries)
3. [Canonical vocabulary](#3-canonical-vocabulary-frozen--do-not-invent-new-keys)
4. [Repo layout](#4-repo-layout)
5. [The contract](#5-the-contract)
   - [5.1 `model_meta.json`](#51-model_metajson-written-by-model-read-by-backend-proxied-to-frontend)
   - [5.2 `GET /api/health`](#52-get-apihealth)
   - [5.3 `GET /api/baselines`](#53-get-apibaselines)
   - [5.4 `POST /api/simulate`](#54-post-apisimulate)
   - [5.5 Warning codes](#55-warning-codes-frozen-enum)
   - [5.6 Errors](#56-errors)
6. [Model spec](#6-model-spec)
   - [6.1 Task](#61-task)
   - [6.2 Correctness rules](#62-non-negotiable-correctness-rules)
   - [6.3 Locked decisions](#63-locked-decisions)
   - [6.4 Experiments](#64-experiments-in-order-results-go-into-experimentscsv)
   - [6.5 Final artifact & interface](#65-final-artifact--interface)
   - [6.6 Outputs](#66-outputs)
   - [6.7 Honesty constraints](#67-honesty-constraints-on-model-output)
7. [Backend spec](#7-backend-spec)
8. [Frontend spec](#8-frontend-spec)
   - [8.1 Structure](#81-structure)
   - [8.2 Layout](#82-layout)
   - [8.3 Behaviour](#83-behaviour)
   - [8.4 Copy rules](#84-copy-rules-hard-requirements)
   - [8.5 Export](#85-export)
   - [8.6 Accessibility](#86-accessibility)
9. [Milestones & handoffs](#9-milestones--handoffs)
10. [Definition of done](#10-definition-of-done-acceptance-tests)
11. [Open decisions](#11-open-decisions)
12. [Appendix — why the contract looks like this](#12-appendix--why-the-contract-looks-like-this)

## 1. Scope

**In (v1):** one wine at a time; choose red or white; load a baseline; move sliders; see expected score, delta, per-slider contributions, uncertainty band, realism warnings; export a formulation note.

**Out (non-goals — non-negotiable for v1):**

- No causal claims. Ever. The tool is a model-sensitivity explorer.
- No blending, no rosé, no multi-lot comparison.
- No accounts, auth, database, or saved sessions.
- No user-supplied datasets.
- No infrastructure beyond one hosted URL on Railway (ADR 0001). A local-only run is
  explicitly *not* acceptable: the course requires a public link.

**Deliverable:** working app, README, and the written report (IMRaD, APA 7) that the
course requires — see §11 #1.

## 2. Ownership & boundaries

| Area | Owns | Must not touch |
| --- | --- | --- |
| Model | data prep, dedupe, splits, experiments, final artifact, `model_meta.json`, `baselines.json` | API routes, React |
| Backend | FastAPI app, request validation, attribution math, warning rules, mock mode | model training, React |
| Frontend | layout, sliders, rendering, export note, UI copy | model, API internals |
| Docs | README, run instructions, results write-up | source of other areas without a PR |

**Nobody is blocked by anybody.** Backend ships a mock model on day 1; frontend builds against it. The model is the only genuinely uncertain part of the project, so the contract is designed to be swappable underneath.

## 3. Canonical vocabulary (frozen — do not invent new keys)

All JSON uses these `snake_case` keys. Only the model layer maps them to the original UCI column names (`"fixed acidity"`, `"free sulfur dioxide"`, …).

| key | label | unit | group | slider step | decimals |
| --- | --- | --- | --- | --- | --- |
| `fixed_acidity` | Fixed acidity | g/L tartaric | acidity | 0.1 | 2 |
| `volatile_acidity` | Volatile acidity | g/L acetic | acidity | 0.01 | 2 |
| `citric_acid` | Citric acid | g/L | acidity | 0.01 | 2 |
| `ph` | pH | — | acidity | 0.01 | 2 |
| `free_sulfur_dioxide` | Free SO₂ | mg/L | protection | 1 | 1 |
| `total_sulfur_dioxide` | Total SO₂ | mg/L | protection | 1 | 1 |
| `sulphates` | Sulphates | g/L | protection | 0.01 | 2 |
| `alcohol` | Alcohol | % vol | body | 0.1 | 1 |
| `residual_sugar` | Residual sugar | g/L | body | 0.1 | 1 |
| `density` | Density | g/cm³ | structure | 0.0001 | 5 |
| `chlorides` | Chlorides | g/L | structure | 0.001 | 3 |

**Notes:**

- `is_red` is **derived from `wine_type`** inside the model layer. It is never a user key and never sent by the client as a feature.
- Slider bounds are **not hardcoded in the frontend**. They come from `GET /api/baselines`: `p05`/`p95` = green zone, `min`/`max` = the observed data bounds, and `physical_min`/`physical_max` = the track the slider travels (red outside `min`/`max`).
- Display formatting (decimals) comes from the API, not from frontend constants.

## 4. Repo layout

```text
data/                 raw CSVs (winequality-red.csv, winequality-white.csv)
artifacts/            model.joblib, model_meta.json, baselines.json, sample_payloads.json, experiments.csv
ml/                   training pipeline (config, data, splits, pipelines, final, metrics),
                      export_handoff_artifacts.py, validate_handoff.py, README/HANDOFF/MODEL_CARD
api/                  FastAPI: main.py, schemas.py, scorer.py, warnings.py
web/                  @enolyze/web — React + Vite + TypeScript
tests/                pytest: contract shapes, §10 acceptance cases, warning codes
schemas/              committed JSON Schema per response (contract-test fixture)
openapi.json          generated by scripts/export_contract.py
notebooks/            phase notebooks (01_eda … 07_final)
scripts/              export_contract.py, notebook builders, one-off tooling
outputs/              phase reports and figures
package.json          pnpm workspace root: one lockfile, one-command dev
pnpm-workspace.yaml   workspace members (web)
Dockerfile            single image: SPA build + API runtime (ADR 0001)
railway.json          Railway build/deploy config
requirements.txt      production deps, exported from uv.lock
```

`ml/` and `api/` are separate on purpose. `ml/` writes `artifacts/`; `api/` only reads
`artifacts/` and never imports a training module, so no estimator code can reach the
runtime image through an import.

## 5. The contract

The contract is **versioned** (`schema_version`) and **model-agnostic**. Changing the model variant must not change any frontend code or any JSON shape.

### 5.1 `model_meta.json` (written by model, read by backend, proxied to frontend)

```json
{
  "schema_version": "1.1",
  "model_version": "2026-12-10T08:06:29Z",
  "variant": "pooled_is_red",
  "target": "quality",
  "target_units": "UCI quality points",
  "feature_order": ["fixed_acidity", "volatile_acidity", "citric_acid", "residual_sugar",
                    "chlorides", "free_sulfur_dioxide", "total_sulfur_dioxide",
                    "density", "ph", "sulphates", "alcohol"],
  "metrics": { "rmse": 0.6646, "mae": 0.5112, "spearman": 0.6618, "r2": 0.4151, "n_test": 1064 },
  "dataset": {
    "name": "Wine Quality (UCI)",
    "source": "UCI Machine Learning Repository",
    "url": "https://archive.ics.uci.edu/dataset/186/wine+quality",
    "license": "CC BY 4.0",
    "n_rows_raw": 6497,
    "n_rows_clean": 5320,
    "n_development": 4256,
    "n_holdout": 1064,
    "citation": "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Modeling wine preferences by data mining from physicochemical properties. Decision Support Systems, 47(4), 547-553. https://doi.org/10.1016/j.dss.2009.05.016"
  },
  "uncertainty": { "residual_std": 0.6645, "band_90": 1.0932, "method": "global_residual_std" },
  "monotonic_cst": {},
  "modeled_features": ["fixed_acidity", "volatile_acidity", "citric_acid",
                       "residual_sugar", "chlorides", "free_sulfur_dioxide",
                       "total_sulfur_dioxide", "density", "ph", "sulphates", "alcohol"],
  "readonly_features": [],
  "baselines_version": "sha256:fa0b276b323d3c5b"
}
```

Ranges are not stored in `model_meta.json`. `baselines.json` is the single owner of
feature ranges and baseline profiles, and `model_meta.json` references it through
`baselines_version`.

`readonly_features` is empty: all 11 chemistry features are modeled.
`monotonic_cst` is empty: the final ExtraTrees model does not use monotonic
constraints. `readonly_features` remains in the contract so a future simplification
decision needs no frontend change.

### 5.2 `GET /api/health`

```json
{
  "status": "ok",
  "model_version": "2026-12-10T08:06:29Z",
  "variant": "pooled_is_red",
  "mock": false
}
```

### 5.3 `GET /api/baselines`

```json
{
  "schema_version": "1.2",
  "wine_types": ["red", "white"],
  "features": [
    {
      "key": "alcohol",
      "label": "Alcohol",
      "unit": "% vol",
      "group": "body",
      "step": 0.1,
      "decimals": 1,
      "modeled": true,
      "ranges": {
        "red":   { "min": 8.4, "p05": 9.2, "p95": 12.5, "max": 14.9,
                   "physical_min": 0.0, "physical_max": 25.0 },
        "white": { "min": 8.0, "p05": 8.9, "p95": 12.8, "max": 14.2,
                   "physical_min": 0.0, "physical_max": 25.0 }
      }
    }
  ],
  "baselines": {
    "red": {
      "id": "typical_red",
      "name": "Typical Vinho Verde Red",
      "source": "balance_centered_real_row",
      "values": { "fixed_acidity": 6.9, "volatile_acidity": 0.51, "citric_acid": 0.23,
                  "residual_sugar": 2.0, "chlorides": 0.072, "free_sulfur_dioxide": 13.0,
                  "total_sulfur_dioxide": 22.0, "density": 0.99438, "ph": 3.4,
                  "sulphates": 0.84, "alcohol": 11.2 }
    },
    "white": {
      "id": "typical_white",
      "name": "Typical Vinho Verde White",
      "source": "balance_centered_real_row",
      "values": { "fixed_acidity": 7.2, "volatile_acidity": 0.21, "citric_acid": 0.31,
                  "residual_sugar": 10.5, "chlorides": 0.035, "free_sulfur_dioxide": 36.0,
                  "total_sulfur_dioxide": 122.0, "density": 0.99478, "ph": 3.12,
                  "sulphates": 0.4, "alcohol": 10.6 }
    }
  },
  "meta": {
    "variant": "pooled_is_red",
    "model_version": "2026-12-10T08:06:29Z",
    "metrics": { "rmse": 0.6646, "mae": 0.5112, "spearman": 0.6618, "r2": 0.4151, "n_test": 1064 },
    "dataset": {
      "name": "Wine Quality (UCI)",
      "source": "UCI Machine Learning Repository",
      "url": "https://archive.ics.uci.edu/dataset/186/wine+quality",
      "license": "CC BY 4.0",
      "n_rows_raw": 6497,
      "n_rows_clean": 5320,
      "n_development": 4256,
      "n_holdout": 1064,
      "citation": "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Modeling wine preferences by data mining from physicochemical properties. Decision Support Systems, 47(4), 547-553. https://doi.org/10.1016/j.dss.2009.05.016"
    },
    "uncertainty": { "residual_std": 0.6645, "band_90": 1.0932, "method": "global_residual_std" },
    "modeled_features": ["fixed_acidity", "volatile_acidity", "citric_acid",
                         "residual_sugar", "chlorides", "free_sulfur_dioxide",
                         "total_sulfur_dioxide", "density", "ph", "sulphates", "alcohol"],
    "readonly_features": []
  }
}
```

The values above match the current shipped baselines. **`artifacts/baselines.json` is the source of truth.** The live `baselines_version` is `sha256:fa0b276b323d3c5b`. Baselines are real, deduplicated rows selected by the model layer so that one-feature slider changes are roughly balanced (about half below the baseline score); the rule and per-type results are recorded in `meta.baseline_selection`.

`metrics` and `dataset` were added in **`schema_version` 1.1**: the course requires an "About the Model" page (algorithm, dataset source, test performance), and carrying it here keeps the API at three endpoints (ADR 0003). The model layer writes both blocks from the same `model_meta.json` it already produces.

`physical_min`/`physical_max` were added in **`schema_version` 1.2**: `min`/`max` are the observed data bounds (leaving them is the `OUT_OF_TRAIN_RANGE` warning), and the physical pair is the wider range a wine can plausibly occupy, which is what the slider travels over (spec §8.2). The values come from `artifacts/baselines.json`, which carries them per feature and wine type.

### 5.4 `POST /api/simulate`

**Request** — both objects must contain **all 11 keys**:

```json
{
  "wine_type": "white",
  "baseline": { "alcohol": 10.4, "...": 0 },
  "features": { "alcohol": 11.2, "...": 0 }
}
```

**Response:**

```json
{
  "schema_version": "1.1",
  "model_version": "2026-12-10T08:06:29Z",
  "variant": "pooled_is_red",
  "wine_type": "white",
  "baseline_score": 5.62,
  "simulated_score": 6.18,
  "delta": 0.56,
  "uncertainty": { "residual_std": 0.6645, "band_90": 1.0932, "low": 5.09, "high": 7.27 },
  "contributions": [
    { "feature": "alcohol", "baseline": 10.4, "current": 11.2,
      "value_delta": 0.8, "contribution": 0.41, "direction": "up" },
    { "feature": "volatile_acidity", "baseline": 0.26, "current": 0.22,
      "value_delta": -0.04, "contribution": 0.19, "direction": "up" }
  ],
  "interaction_residual": -0.04,
  "extreme_features": ["total_sulfur_dioxide"],
  "out_of_range_features": [],
  "warnings": [
    {
      "code": "FREE_SO2_GT_TOTAL",
      "severity": "warn",
      "message": "Free SO₂ exceeds total SO₂, which is physically impossible.",
      "features": ["free_sulfur_dioxide", "total_sulfur_dioxide"]
    }
  ]
}
```

#### Attribution algorithm (backend-owned)

One-at-a-time counterfactual, recomputed on every request:

```python
pred_baseline = score(wine_type, baseline)
pred_current  = score(wine_type, features)
delta         = pred_current - pred_baseline

for each feature f where features[f] != baseline[f]:
    x = baseline.copy(); x[f] = features[f]
    contributions[f] = score(wine_type, x) - pred_baseline

interaction_residual = delta - sum(contributions)
```

**Rules:**

- Unchanged features are **omitted** from `contributions`.
- `direction` is the sign of `contribution` (`"up"` / `"down"`), not the sign of `value_delta`. They frequently disagree (e.g. volatile acidity down → score up).
- `interaction_residual` is always present, even when `0.0`.
- Contributions are rounded to 2 decimals **server-side**; `value_delta` uses the feature's `decimals`. The frontend must not re-format or re-order numbers.
- If a feature is in `readonly_features`, it is **excluded from scoring entirely**, so it can never produce a contribution. The UI shows it as a labeled value.

#### Uncertainty

`band_90` is derived from the global residual standard deviation (`1.645 × residual_std`) and applied to the **simulated score**:

```python
low  = simulated_score - band_90
high = simulated_score + band_90
```

Copy rule: this is a **typical model error band**, not a per-wine confidence interval. See §8 for the exact wording.

### 5.5 Warning codes (frozen enum)

| Code | Severity | Trigger |
| --- | --- | --- |
| `FREE_SO2_GT_TOTAL` | `warn` | free SO₂ > total SO₂ |
| `PH_ACIDITY_MISMATCH` | `warn` | pH inconsistent with fixed acidity (regression on cleaned data) |
| `DENSITY_COMPOSITION_MISMATCH` | `warn` | density far from what alcohol + residual sugar predict |
| `ALCOHOL_DENSITY_CONFLICT` | `warn` | high alcohol + high density + low sugar |
| `EXTREME_TAIL` | `info` | any value outside `p05–p95` |
| `OUT_OF_TRAIN_RANGE` | `warn` | any value outside observed `min–max` |
| `MOLECULAR_SO2_LOW` | `info` | molecular SO₂ below protective threshold *(not in v1 — omitted from the emitted enum until the model supports it)* |

**Rules:**

- Warnings are **advisory only**. They never block a request and never disable a slider.
- Multiple warnings may fire for one request; the array is ordered `warn` before `info`.
- `extreme_features` and `out_of_range_features` are always computed, independent of whether a warning object was emitted.
- Every code must have a backend unit test that triggers it.

### 5.6 Errors

```json
{ "error": { "code": "MISSING_FEATURE", "message": "Missing feature: alcohol", "field": "alcohol" } }
```

| Code | HTTP | Meaning |
| --- | --- | --- |
| `BAD_REQUEST` | 400 | malformed body |
| `UNKNOWN_WINE_TYPE` | 400 | not `red` / `white` |
| `MISSING_FEATURE` | 400 | fewer than 11 keys in a map |
| `UNKNOWN_FEATURE` | 400 | key not in the frozen vocabulary |
| `NON_FINITE` | 400 | NaN / Infinity / string |
| `SCHEMA` | 422 | pydantic validation failure |
| `INTERNAL` | 500 | unexpected; message must not leak stack traces |

## 6. Model spec

### 6.1 Task

Regression on `quality` (ordinal integer treated as continuous). The product output is a smooth expected score; class labels are derived only for reporting.

### 6.2 Non-negotiable correctness rules

1. Deduplicate **before** splitting, on `features + quality + type`. Expected removal: **1,177 rows** (red 240, white 937). The two cross-type collisions make `type` mandatory in the key.
2. Keep the extremes (16 implausible-but-real flags). Drop nothing else.
3. Any preprocessing stays inside a scikit-learn `Pipeline`, fitted on training folds only. The shipped ExtraTrees needs none; the direct estimator was verified for exact parity against the pipeline.
4. One frozen set of fold assignments, reused by every model compared.
5. Repeated stratified CV by `type × quality_bin` with bins `[0,4] [5] [6] [7] [8,10]`.
6. The holdout is the final evaluation. It was examined during revisions, so the shipped holdout result is reported as a **repeated-holdout estimate**.
7. Fixed seeds, pinned versions, one `config.yaml`, an append-only `experiments.csv`.

### 6.3 Locked decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Target framing | Regression, continuous | a class flip makes the UI unusable; smooth delta is the product |
| Primary estimator | `ExtraTreesRegressor` | best validation performer; 300 trees, leaf 1, max_features 0.5 |
| Baseline templates | Representative real rows (`artifacts/baselines.json`) | internally consistent chemistry; medians are synthetic and off-manifold |
| Reference points | mean-predictor + linear/ridge | without these, "good" is undefined |
| Feature set | all 11 chemistry features + `is_red` | no derived features; no log1p; no simplification adopted |
| Monotonic constraints | none | final model does not use them |
| Product precision | never present beyond 0.1 | holdout RMSE ≈ 0.66; more digits are fake |

### 6.4 Experiments (in order, results go into `experiments.csv`)

**Phase 5 — family and variant screening.**

- 5A: broad family screen on 10 development splits.
- 5B: variant screen within the promoted families.
- 5C: confirmation of the family champions on all 25 development folds.
- Promotion band: 0.01 RMSE.
- Result: ExtraTrees was the leading family; XGBoost and SVR were benchmarks.

**Phase 6 — nested tuning.**

- 5 outer × 5 inner nested CV.
- ExtraTrees, XGBoost, and SVR tuned on development data.
- Feature-set and SVR log1p choices were inside the inner search.
- Result: ExtraTrees was the best validation model.
- The tuned ExtraTrees improved over the 5C champion by only 0.0029, below the 0.01 parsimony threshold, so the simpler 5C configuration was retained.
- No derived features and no log1p transformation were adopted.

**Phase 7 — simplification and final evaluation.**

- Feature Simplification Check on density, fixed acidity, and free SO₂.
- No simplification improved RMSE by 0.01, so all features were kept.
- Final holdout evaluation: RMSE 0.6646, MAE 0.5112, R² 0.4151, Spearman ρ 0.6618, n = 1,064.
- The model is high-variance and data-limited; regularized alternatives generalize worse.
- No monotonic constraints were used.

### 6.5 Final artifact & interface

`artifacts/model.joblib` is a dictionary:

```python
{
    "estimator": fitted_extra_trees,
    "model": "ExtraTrees",
    "feature_order": [
        "fixed acidity", "volatile acidity", "citric acid",
        "residual sugar", "chlorides", "free sulfur dioxide",
        "total sulfur dioxide", "density", "pH",
        "sulphates", "alcohol", "is_red",
    ],
    "api_feature_order": [
        "fixed_acidity", "volatile_acidity", "citric_acid",
        "residual_sugar", "chlorides", "free_sulfur_dioxide",
        "total_sulfur_dioxide", "density", "ph",
        "sulphates", "alcohol",
    ],
    "wine_type_flag": "is_red",
    "trained_rows": 5320,
    "sklearn_version": "1.9.1",
}
```

The backend **must**:

- verify all 11 API keys are present and finite,
- map `api_feature_order` to `feature_order`,
- inject `is_red = 1` for red and `0` for white,
- build one DataFrame row in `feature_order`,
- call `artifact["estimator"].predict(row)`,
- return a raw float (rounding is the backend/UI job).

The backend does not import training code from `ml/`.

### 6.6 Outputs

| Artifact | Contents |
| --- | --- |
| `artifacts/model.joblib` | dict with fitted ExtraTrees, feature orders, `is_red` rule, training rows, sklearn version |
| `artifacts/model_meta.json` | §5.1 exactly |
| `artifacts/baselines.json` | feature metadata, ranges, baseline profiles, `baselines_version` |
| `ml/README.md` | how to retrain, expected runtime, expected metrics |
| `artifacts/experiments.csv` | every run: phase, stage, model, params, metrics, notes |
| `outputs/phase7_final/figures/` | final model diagnostics and holdout figures |

### 6.7 Honesty constraints on model output

- Predictions compress toward the middle of the quality scale (mean reversion). Scores are estimates, not measurements.
- `residual_std` is a **global typical error**, not a per-wine interval.
- A delta smaller than `residual_std` is indistinguishable from noise and the UI must say so.
- The model is high-variance and data-limited; R² is around 0.39–0.42.
- The holdout was evaluated during revisions, so the final holdout number is a repeated-holdout estimate.
- There are no monotonic constraints in the final model.

## 7. Backend spec

- **FastAPI**, Python 3.11+, one process, artifacts loaded at startup.
- **Mock mode is mandatory and ships first.** `MOCK_MODE=1` returns deterministic pseudo-scores (hash the input vector) with the **exact same response shape**. It is the frontend's development target and the contract-test fixture.
- `POST /api/simulate` is **stateless**. The baseline arrives in every request; the server stores nothing.
- Warning logic lives in `api/warnings.py` as pure functions over `(wine_type, features, ranges)` — unit-testable with no HTTP.
- Request/response models in `api/schemas.py` (pydantic v2), exported to JSON Schema and committed so frontend can generate/verify types.
- **Contract tests** (`pytest`) validate every response against the schema, run against both mock and real artifacts.
- Target p95 latency **< 100 ms**. One `/simulate` costs 1 + k model calls (`k` = changed features); with `k ≤ 11` that is trivial for ExtraTrees.
- CORS: allow `http://localhost:5173` (Vite) and the deployed origin only.
- No request logging of personal data. Log `{variant, wine_type, n_changed, latency_ms, warning_codes}` only.
- Environment: `.env` for `MOCK_MODE`, `ARTIFACT_DIR`, `ALLOWED_ORIGINS`. No secrets in the repo.
- The same process serves `web/dist` at `/` when it exists, so the deployed app is same-origin and CORS matters only to the Vite dev server (ADR 0001).
- Contract tests and unit tests live in `tests/` at the repo root. `scripts/export_contract.py --check` fails CI when the committed `openapi.json` or `schemas/*.json` drift from `api/schemas.py`.

API surface, for the avoidance of doubt: **three endpoints, nothing else.** No `/api/predict`, no `/api/models`, no user state.

## 8. Frontend spec

### 8.1 Structure

- React + Vite + TypeScript. No component library required; keep it small.
- One state object per session:

```ts
type SimState = {
  wineType: "red" | "white";
  baseline: Record<FeatureKey, number>;  // immutable snapshot
  current: Record<FeatureKey, number>;   // live slider values
  dirty: Set<FeatureKey>;                // current !== baseline
};
```

- **Never compute contributions, warnings, or uncertainty client-side.** Render what `/simulate` returns. This is what keeps the model swappable.
- Feature metadata (labels, units, groups, steps, decimals, ranges) comes exclusively from `/api/baselines`.

### 8.2 Layout

- **Baseline loader:** wine type toggle and template name in the shell; "Reset to baseline" sits with the parameter legend, fixed above the parameter scroll on desktop.
- **Left — sliders**, grouped and ordered exactly `acidity / protection / body / structure`. Track colours, from the middle outwards: green = `p05–p95`, amber = outside that but within the observed `min–max`, red = outside `min–max` but still inside `physical_min–physical_max`. The slider travels the physical range, so a what-if can leave the training data; the red zone is the cue, and the API's `OUT_OF_TRAIN_RANGE` warning is the confirmation (warnings never block, §5.5). Each slider's `−`/`+` steppers move by one model step, and a reset icon appears beside the value once it differs from the baseline. `readonly_features` render as static values with a tooltip: *"Reported, not modeled — does not affect the score."*
- **Right — results**, sticky on desktop (≥1024px). Below that the panel stays inline under the sliders, and a sticky score bar links to it. The bar is the compact readout, not a second live region:
  - baseline vs simulated score (2 decimals), delta chip,
  - Import and Export Formulation Note at the top of the card,
  - uncertainty band as the band, not a point,
  - contribution list sorted by `|contribution|`, each row a direction arrow and the signed score-point value, plus an "Other / interactions" row shown when `|interaction_residual| > 0.05`; the list scrolls inside the card rather than growing it,
  - the warning list, `warn` above `info`, behind the amber warnings icon on the card's top row, which pulses three times when warnings appear.

### 8.3 Behaviour

- Debounce slider input **150 ms**.
- Abort the in-flight request on new input (`AbortController`); ignore stale responses.
- Show a subtle updating indicator; never blank the panel mid-drag.
- On `400`: revert the offending slider, show an inline field error.
- On network failure: dim the last good result, show retry.
- Switching wine type reloads that type's baseline and clears `dirty`.

### 8.4 Copy rules (hard requirements)

Allowed: "expected", "estimate", "directional", "tends to".
Forbidden: "will improve", "causes", "recommended", "optimal", "best".

**Mandatory strings:**

- In the page intro: *"Every score is an estimate, not a measurement."* The score card itself does not repeat it.
- Adjacent to the band: *"Typical model error, not a confidence interval for this wine."*
- When `|delta| < residual_std`: *"This change is within typical model error — treat it as directional only."*
- Footer: *"Patterns in observational lab data, not causal effects. Not a replacement for bench trials."*

### 8.5 Export

Client-side download, no server call. Markdown file named `formulation-note-<wineType>-<timestamp>.md` containing:

```markdown
# Formulation Note — <wine type>
Generated: <ISO timestamp> · Model: <variant> / <model_version>

| Parameter | Baseline | Adjusted | Change |
|---|---|---|---|
| Alcohol (% vol) | 10.4 | 11.2 | +0.80 |

Expected score: 5.62 → 6.18 (Δ +0.56)
Typical model error: ±1.09 (90%)

## Notes
- <warning messages, or "No realism warnings.">

> <the disclaimer from §8.4>
```

### 8.6 Accessibility

- Real `<input type="range">` elements, keyboard operable, each with a visible label and `aria-valuetext` including units.
- Warnings container uses `aria-live="polite"`.
- Score changes are announced at most once per settled request, not per keystroke.
- Contrast ≥ 4.5:1 for all text; the amber "tail" state is not the sole signal of anything — it always has a text label too.

## 9. Milestones & handoffs

| # | Milestone | Owner | Unblocks |
| --- | --- | --- | --- |
| 1 | Contract freeze (this doc) + committed JSON Schemas | all | everything |
| 2 | Backend skeleton + **mock mode** returning the full shape | backend | frontend |
| 3 | Cleaned data, frozen splits, `baselines.json` with real values | model | backend real mode |
| 4 | Phase 5–7 model selection complete (family/variant screen, nested tuning, simplification, holdout) → `pooled_is_red` chosen | model | final model |
| 5 | `model.joblib` + `model_meta.json` shipped | model | backend swap |
| 6 | Frontend complete against mock → base URL switched to real | frontend | demo |
| 7 | End-to-end acceptance + README + IMRaD report | docs | submission |

**Handoff rules.** Each milestone lands as a PR that keeps `main` runnable. The model owns the *values* in `baselines.json`; nobody else edits that file. The backend owns the *shape* of the contract; changes to it require a `schema_version` bump and a note in this doc.

## 10. Definition of done (acceptance tests)

1. `GET /api/baselines` alone is sufficient to render every slider with correct bounds, groups, units, steps — **no hardcoded chemistry in the frontend**.
2. Simulating the baseline unchanged returns `delta == 0`, empty `contributions`, `interaction_residual == 0`.
3. Changing one slider returns exactly one contribution. Changing *k* returns *k* contributions, and `Σ contributions + interaction_residual ≈ delta` (±0.02).
4. Switching `variant` to `pooled_is_red` changes **no** frontend code and **no** response shape; `variant` is display text, not a UI branch.
5. Every warning code has a test that fires it and a test that does not.
6. `readonly_features` empty and non-empty both render correctly.
7. Export note contains parameters, delta, band, warnings, disclaimer, timestamp, and `model_version`.
8. `ml/README.md` reproduces the shipped metrics within tolerance on a clean machine.
9. The app never displays a number with more precision than the contract allows, and never uses forbidden copy (§8.4).
10. A naive reader of the UI cannot come away believing the tool proved a causal effect.

## 11. Open decisions

| # | Decision | Resolution |
| --- | --- | --- |
| 1 | Written report required? | **Yes.** Course deliverable 5: IMRaD, APA 7, 10% of the standard rubric. Milestone 7 includes it. |
| 2 | Blend mode in v1? | **Document only.** `PROJECT_PLAN.md` §9 stays narrative, not code. |
| 3 | Deployment | **One hosted Railway URL**, single Docker image (ADR 0001). Local-only is not acceptable. |
| 4 | Baseline source | **Representative rows** (§6.3), locked unless evidence says otherwise. |
| 5 | Score precision | **Resolved.** The API returns a raw continuous float; the UI displays **one decimal** (`SCORE_DECIMALS` in `web/src/lib/format.ts`). The backend does not round. |

## 12. Appendix — why the contract looks like this

**`readonly_features` exists on day one, even though it will be empty.** Phase 7 kept all 11 chemistry features, so the final contract ships `readonly_features = []`. The field stays so a future simplification could make sliders display-only without a frontend rewrite.

**Mock mode is not a formality.** The most likely failure mode for this project is the frontend inventing its own contribution math because `/simulate` was not ready. Mock mode with the exact response shape removes the temptation and doubles as the contract test fixture.

**Attribution is server-side on purpose.** One-at-a-time counterfactuals are easy to reimplement badly in JavaScript, and a frontend copy would silently drift from the model. The server is the single implementation.

**The contract is variant-agnostic.** The final model is one pooled ExtraTrees with `is_red` (`variant = "pooled_is_red"`). `variant` is a string the UI displays, not a branch the UI takes.

**Precision is applied once, in the UI.** The API returns a raw continuous float; the frontend renders one decimal. Rounding server-side as well would let the contribution list drift from the delta.

**Known limitation to state in the README.** The 11 features omit colour, tannin, and phenolics — the main chemical differences between red and white — so "type" here is largely a distributional distinction, not a compositional one.
