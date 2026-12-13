# Model Handoff — Backend and Frontend

The app consumes three files from the group project’s model-owned `artifacts/` folder:

```text
artifacts/model.joblib
artifacts/model_meta.json
artifacts/baselines.json
```

In this working copy they are:

```text
enolyze/artifacts/model.joblib
enolyze/artifacts/model_meta.json
enolyze/artifacts/baselines.json
```

Copy those three files into the group project’s `artifacts/` directory. Do not copy the rest of `enolyze/` into the app runtime.

## Model

```text
ExtraTreesRegressor
n_estimators = 300
min_samples_leaf = 1
max_features = 0.5
max_depth = None
min_samples_split = 2

features = 11 chemistry features + is_red
```

## Contract

`model.joblib` is a dictionary:

```python
{
    "estimator": fitted_extra_trees,
    "model": "ExtraTrees",
    "feature_order": [
        "fixed acidity",
        "volatile acidity",
        "citric acid",
        "residual sugar",
        "chlorides",
        "free sulfur dioxide",
        "total sulfur dioxide",
        "density",
        "pH",
        "sulphates",
        "alcohol",
        "is_red",
    ],
    "api_feature_order": [
        "fixed_acidity",
        "volatile_acidity",
        "citric_acid",
        "residual_sugar",
        "chlorides",
        "free_sulfur_dioxide",
        "total_sulfur_dioxide",
        "density",
        "ph",
        "sulphates",
        "alcohol",
    ],
    "wine_type_flag": "is_red",
    "trained_rows": 5320,
    "sklearn_version": "1.9.1",
}
```

Backend mapping:

1. Receive the 11 snake_case API keys and `wine_type`.
2. Map them to the 12 `feature_order` columns.
3. Set `is_red = 1` for red and `0` for white.
4. Build one DataFrame row.
5. Call `artifact["estimator"].predict(row)`.
6. Return the raw float as `predicted_quality`.

The backend does not need to import anything from `ml/`.

## Metrics

`model_meta.json` contains the final holdout metrics:

```text
RMSE      0.6646
MAE       0.5112
Spearman  0.6618
R²        0.4151
n_test    1064
```

`baselines_version` must match between `model_meta.json` and `baselines.json`:

```text
sha256:fa0b276b323d3c5b
```

## Variant

```text
variant = "pooled_is_red"
```

There is no Level 0/1/2 or `level` field. The model is one pooled ExtraTrees with `is_red`.

## Baselines

`baselines.json` owns:

- feature metadata,
- per-type ranges,
- baseline wine profiles,
- `baselines_version`.

`model_meta.json` does not contain ranges; it references them through `baselines_version`.

Baseline wines are **real, deduplicated rows** selected by
`ml/baseline_selection.py` so that one-feature slider changes are roughly
balanced (about half below the baseline score). The rule is type-agnostic and
runs during artifact export; the per-type results are stored in
`baselines.json` under `meta.baseline_selection`.

## Sample payloads

`artifacts/sample_payloads.json` contains typical red and white wines with expected predictions. Use it as an integration test.

## Validation

From `enolyze/`:

```bash
python ml/validate_handoff.py
```

The script checks:

- artifact loads,
- feature orders match,
- `baselines_version` matches,
- sample predictions reproduce.

## Documentation changes needed in the group project

- README: replace “scaffold / model does not exist” with the final model status.
- README: update the artifact table to reflect the dict artifact and new metrics.
- README: set `MOCK_MODE=0` once artifacts are installed.
- `docs/project-spec.md` §5.1/§8.1: use the canonical `model_meta.json` shape; no ranges; `readonly_features=[]`.
- `docs/project-spec.md` §6: replace HGB/Test A/Test B/Test C/Levels with the actual Phase 5–7 model.
- `docs/project-spec.md` §6.5: document the dict artifact and mapping.
- `docs/project-spec.md` §6.6: update artifact/output names.
- `docs/project-spec.md` §9–§11: update model milestones, acceptance item 4, and score precision.

Do not edit backend/frontend implementation sections.

## Limitations

- Mean reversion at extreme quality scores.
- R² 0.39–0.42; much variance unexplained.
- Not causal.
- Not a sensory or regulatory measurement.
- Repeated-holdout caveat.
- ExtraTrees cannot extrapolate outside training ranges.
