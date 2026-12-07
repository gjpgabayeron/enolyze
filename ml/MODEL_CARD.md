# Model Card — ExtraTrees Wine Quality Estimator

## Model

- Type: `ExtraTreesRegressor`
- Target: `quality`
- Task: regression
- Features: 11 wine-chemistry measurements plus `is_red`
- Preprocessing: none for the tree model; `is_red` is injected from wine type
- Hyperparameters: `n_estimators=300`, `min_samples_leaf=1`, `max_features=0.5`, `max_depth=None`, `min_samples_split=2`
- Training rows: 5,320 cleaned rows
- Training data: UCI Wine Quality (red + white), deduplicated

## Reported performance

| Evaluation | RMSE | MAE | R² |
|---|---:|---:|---:|
| 25-fold development CV | 0.6880 ± 0.0100 | 0.5252 | 0.3919 |
| Holdout | 0.6646 | 0.5112 | 0.4151 |

Holdout Spearman ρ: 0.6618.

## Intended use

- A research and educational estimate of expected wine quality from chemistry.
- A what-if simulator for comparing chemistry changes against a baseline wine.
- A screening aid before sensory evaluation.

## Not intended use

- A guarantee of sensory quality.
- A replacement for tasting panels.
- A legal or regulatory quality decision.
- A causal tool. Correlations in observational data are not causal effects.
- A reliable predictor of extreme quality scores.

## Limitations

- Mean reversion: the model compresses predictions toward the middle of the quality scale.
- Low-quality wines are overpredicted; high-quality wines are underpredicted.
- R² is around 0.39–0.42; much variance is unexplained.
- The holdout was evaluated during revisions, so the final holdout number is a repeated-holdout estimate.
- Tree models cannot extrapolate beyond observed feature ranges.
- The model is pooled with `is_red`; per-type metrics are diagnostic only.

## Uncertainty

`residual_std = 0.6645` and `band_90 = 1.0932`.

The 90% band is a typical model-error band, not a per-wine confidence interval.
