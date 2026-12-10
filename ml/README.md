# Model Layer

This folder trains the final ExtraTrees model and exports the three artifacts the app consumes.

## Final model

```text
ExtraTreesRegressor
n_estimators = 300
min_samples_leaf = 1
max_features = 0.5
max_depth = None
min_samples_split = 2

features = all 11 chemistry features + is_red
derived features = none
log1p = none
```

## Reported performance

| Evaluation             |            RMSE |        MAE |         R² |
| ---------------------- | --------------: | ---------: | ---------: |
| 25-fold development CV | 0.6880 ± 0.0100 |     0.5252 |     0.3919 |
| Holdout (1,064 rows)   |      **0.6646** | **0.5112** | **0.4151** |

Holdout bias: +0.0011.

Spearman ρ on the holdout: 0.6618.

The shipped artifact is refit on all **5,320 cleaned rows**. The reported metrics come from the Phase 7 development/holdout evaluation.

## App artifacts

The app consumes:

```text
artifacts/model.joblib
artifacts/model_meta.json
artifacts/baselines.json
```

`model.joblib` is a dictionary, not a bare estimator:

```python
{
    "estimator": fitted_extra_trees,
    "model": "ExtraTrees",
    "feature_order": FEATURES + ["is_red"],
    "api_feature_order": [11 snake_case API keys],
    "wine_type_flag": "is_red",
    "trained_rows": 5320,
    "sklearn_version": "1.9.1",
}
```

## Baseline selection

The baseline wines in `baselines.json` are real, deduplicated rows chosen so
that one-feature slider changes are balanced: roughly half fall below the
baseline's predicted score. The rule is type-agnostic and runs during export:

```text
candidates = real rows of the wine type
eligible   = predicted score in [5.8, 6.2], all 11 features within p05-p95
score      = |below_p05p95 - 0.5| + 0.3 * |below_minmax - 0.5|
select     = lowest score
```

The per-type results are stored in `baselines.json` under
`meta.baseline_selection`. The implementation is `ml/baseline_selection.py`.

## Regenerate

From `enolyze/`:

```bash
python -m ml.export_handoff_artifacts
```

This writes the model artifact, `model_meta.json`, the updated `baselines.json`, and `sample_payloads.json`.

## Validate

```bash
python ml/validate_handoff.py
```

The script checks that the artifact loads, the contract keys match, and the sample payload predictions are reproduced.

## Limitations

- The model shows mean reversion: it overpredicts low-quality wines and underpredicts high-quality wines.
- R² is around 0.39–0.42, so much variance is unexplained.
- It is not causal and is not a replacement for sensory or regulatory evaluation.
- ExtraTrees cannot extrapolate outside the training feature ranges.
- The holdout was evaluated during revisions; treat the final holdout result as a repeated-holdout estimate.
