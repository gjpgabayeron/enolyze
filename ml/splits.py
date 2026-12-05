import hashlib
import json

import numpy as np
import pandas as pd
from sklearn.model_selection import RepeatedStratifiedKFold, train_test_split

from .config import TARGET, TYPE

BAND_LABELS = ["3-4", "5", "6", "7", "8-9"]
BAND_BINS = [2, 4, 5, 6, 7, 9]


def quality_band(quality):
    """Coarse quality bands used only for splitting."""
    return pd.cut(
        quality,
        bins=BAND_BINS,
        labels=BAND_LABELS,
    ).astype(str)


def strata(df):
    """Stratification key: wine type × coarse quality band."""
    return (df[TYPE] + "_" + quality_band(df[TARGET])).to_numpy()


def make_holdout(df, test_size=0.20, seed=2026):
    """Return positional indices for development and holdout rows."""
    indices = np.arange(len(df))
    dev_idx, hold_idx = train_test_split(
        indices,
        test_size=test_size,
        random_state=seed,
        stratify=strata(df),
    )
    return np.sort(dev_idx), np.sort(hold_idx)


def make_dev_folds(df, dev_idx, n_splits=5, n_repeats=5, seed=42):
    """Return repeated stratified folds as positional indices into df."""
    dev = df.iloc[dev_idx].reset_index(drop=True)
    cv = RepeatedStratifiedKFold(
        n_splits=n_splits,
        n_repeats=n_repeats,
        random_state=seed,
    )
    folds = []
    for train_pos, test_pos in cv.split(dev, strata(dev)):
        folds.append((dev_idx[train_pos], dev_idx[test_pos]))
    return folds


def split_summary(df, dev_idx, hold_idx, folds):
    """Small dictionary summary for the notebook/report."""
    dev = df.iloc[dev_idx]
    hold = df.iloc[hold_idx]
    return {
        "total_rows": int(len(df)),
        "development_rows": int(len(dev)),
        "holdout_rows": int(len(hold)),
        "development_by_type": {
            t: int((dev[TYPE] == t).sum()) for t in ["red", "white"]
        },
        "holdout_by_type": {
            t: int((hold[TYPE] == t).sum()) for t in ["red", "white"]
        },
        "n_folds": int(len(folds)),
        "fold_test_sizes": [int(len(test)) for _, test in folds],
    }


def fold_hash(folds):
    """Deterministic hash of the fold indices."""
    payload = [
        [list(map(int, train)), list(map(int, test))]
        for train, test in folds
    ]
    text = json.dumps(payload, separators=(",", ":"))
    return "sha256:" + hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
