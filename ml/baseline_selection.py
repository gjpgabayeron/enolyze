"""Select a real baseline wine whose slider behaviour is balanced.

The what-if UI starts from a baseline wine. If that baseline sits on a local
maximum of the model's response surface, almost every slider move lowers the
predicted score, which makes the product feel one-directional. This module
chooses a real row whose one-feature predictions fall roughly half below and
half above the baseline, while keeping the wine plausible.

The rule is type-agnostic: red and white use the same search.
"""

import numpy as np
import pandas as pd

from .baselines import API_KEY
from .config import FEATURES, TARGET

TARGET_DOWN = 0.5
MINMAX_WEIGHT = 0.3
PRED_LOW = 5.8
PRED_HIGH = 6.2
SEARCH_POINTS = 11
VALIDATE_POINTS = 41


def _is_red(wine_type):
    return 1 if wine_type == "red" else 0


def _predict(estimator, frame, wine_type):
    data = frame[FEATURES].copy()
    data["is_red"] = _is_red(wine_type)
    return estimator.predict(data[[*FEATURES, "is_red"]])


def _share_down(estimator, frame, wine_type, ranges_model, bound, n_points):
    """Share of one-feature slider positions below each row's own prediction."""
    base = _predict(estimator, frame, wine_type)
    n_rows = len(frame)
    blocks = []
    for feature in FEATURES:
        if bound == "p05p95":
            lo = ranges_model[feature]["p05"]
            hi = ranges_model[feature]["p95"]
        else:
            lo = ranges_model[feature]["min"]
            hi = ranges_model[feature]["max"]
        for value in np.linspace(lo, hi, n_points):
            block = frame[FEATURES].copy()
            block[feature] = value
            blocks.append(block)

    big = pd.concat(blocks, ignore_index=True)
    pred = _predict(estimator, big, wine_type).reshape(len(FEATURES), n_points, n_rows)
    return (pred < base[None, None, :]).mean(axis=(0, 1))


def select_balanced_baseline(
    frame,
    estimator,
    ranges_model,
    wine_type,
    target=TARGET_DOWN,
    minmax_weight=MINMAX_WEIGHT,
    pred_low=PRED_LOW,
    pred_high=PRED_HIGH,
    search_points=SEARCH_POINTS,
):
    """Return the real row that best balances one-feature slider changes.

    Candidates must be plausible (all features inside the type's p05-p95) and
    near a typical predicted score. The objective balances the p05-p95 slider
    range first and the full min-max range second.
    """
    frame = frame[[*FEATURES, TARGET]].reset_index(drop=True)
    pred = _predict(estimator, frame, wine_type)

    lower = np.array([ranges_model[f]["p05"] for f in FEATURES])
    upper = np.array([ranges_model[f]["p95"] for f in FEATURES])
    values = frame[FEATURES].to_numpy()
    plausible = np.all((values >= lower) & (values <= upper), axis=1)
    eligible = plausible & (pred >= pred_low) & (pred <= pred_high)
    if not bool(eligible.any()):
        raise RuntimeError(f"no eligible baseline candidate for {wine_type}")

    eligible_frame = frame.loc[eligible].reset_index(drop=True)
    candidate_features = eligible_frame[FEATURES]
    candidate_pred = pred[eligible]

    down_p95 = _share_down(
        estimator,
        candidate_features,
        wine_type,
        ranges_model,
        "p05p95",
        search_points,
    )
    down_minmax = _share_down(
        estimator,
        candidate_features,
        wine_type,
        ranges_model,
        "minmax",
        search_points,
    )
    objective = np.abs(down_p95 - target) + minmax_weight * np.abs(down_minmax - target)
    best = int(np.argmin(objective))
    chosen = eligible_frame.iloc[best]

    return {
        "wine_type": wine_type,
        "values": {API_KEY[feature]: round(float(chosen[feature]), 6) for feature in FEATURES},
        "model_values": {feature: float(chosen[feature]) for feature in FEATURES},
        "reference_quality": int(chosen[TARGET]),
        "predicted_quality": float(candidate_pred[best]),
        "below_baseline_p05p95": float(down_p95[best]),
        "below_baseline_minmax": float(down_minmax[best]),
        "objective": float(objective[best]),
        "n_eligible": int(eligible.sum()),
    }


def per_feature_down(
    estimator,
    values_model,
    ranges_model,
    wine_type,
    n_points=VALIDATE_POINTS,
):
    """Per-feature share of slider positions below the baseline prediction."""
    row = pd.DataFrame([values_model])[FEATURES]
    base = _predict(estimator, row, wine_type)[0]
    result = {}
    for feature in FEATURES:
        lo = ranges_model[feature]["p05"]
        hi = ranges_model[feature]["p95"]
        grid = pd.DataFrame([values_model] * n_points)[FEATURES]
        grid[feature] = np.linspace(lo, hi, n_points)
        pred = _predict(estimator, grid, wine_type)
        result[feature] = float(np.mean(pred < base))
    return result
