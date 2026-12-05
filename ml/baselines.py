import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd

from .config import FEATURES, TARGET, TYPE

WINE_TYPES = ["red", "white"]
MARGIN_FRACTION = 0.10

API_KEY = {
    "fixed acidity": "fixed_acidity",
    "volatile acidity": "volatile_acidity",
    "citric acid": "citric_acid",
    "residual sugar": "residual_sugar",
    "chlorides": "chlorides",
    "free sulfur dioxide": "free_sulfur_dioxide",
    "total sulfur dioxide": "total_sulfur_dioxide",
    "density": "density",
    "pH": "ph",
    "sulphates": "sulphates",
    "alcohol": "alcohol",
}

LABEL = {
    "fixed acidity": "Fixed acidity",
    "volatile acidity": "Volatile acidity",
    "citric acid": "Citric acid",
    "residual sugar": "Residual sugar",
    "chlorides": "Chlorides",
    "free sulfur dioxide": "Free SO₂",
    "total sulfur dioxide": "Total SO₂",
    "density": "Density",
    "pH": "pH",
    "sulphates": "Sulphates",
    "alcohol": "Alcohol",
}

UNIT = {
    "fixed acidity": "g/L tartaric",
    "volatile acidity": "g/L acetic",
    "citric acid": "g/L",
    "residual sugar": "g/L",
    "chlorides": "g/L",
    "free sulfur dioxide": "mg/L",
    "total sulfur dioxide": "mg/L",
    "density": "g/cm³",
    "pH": "—",
    "sulphates": "g/L",
    "alcohol": "% vol",
}

GROUP = {
    "fixed acidity": "acidity",
    "volatile acidity": "acidity",
    "citric acid": "acidity",
    "pH": "acidity",
    "free sulfur dioxide": "protection",
    "total sulfur dioxide": "protection",
    "sulphates": "protection",
    "alcohol": "body",
    "residual sugar": "body",
    "density": "structure",
    "chlorides": "structure",
}

STEP = {
    "fixed acidity": 0.1,
    "volatile acidity": 0.01,
    "citric acid": 0.01,
    "residual sugar": 0.1,
    "chlorides": 0.001,
    "free sulfur dioxide": 1.0,
    "total sulfur dioxide": 1.0,
    "density": 0.0001,
    "pH": 0.01,
    "sulphates": 0.01,
    "alcohol": 0.1,
}

DECIMALS = {
    "fixed acidity": 2,
    "volatile acidity": 2,
    "citric acid": 2,
    "residual sugar": 1,
    "chlorides": 3,
    "free sulfur dioxide": 1,
    "total sulfur dioxide": 1,
    "density": 5,
    "pH": 2,
    "sulphates": 2,
    "alcohol": 1,
}

PHYSICAL = {
    "fixed acidity": (0.0, 25.0),
    "volatile acidity": (0.0, 3.0),
    "citric acid": (0.0, 5.0),
    "residual sugar": (0.0, 200.0),
    "chlorides": (0.0, 2.0),
    "free sulfur dioxide": (0.0, 600.0),
    "total sulfur dioxide": (0.0, 600.0),
    "density": (0.95, 1.15),
    "pH": (2.0, 5.0),
    "sulphates": (0.0, 5.0),
    "alcohol": (0.0, 25.0),
}


def representative_row(frame):
    """Phase 1 representative row: nearest the median in median/IQR space."""
    med = frame[FEATURES].median()
    iqr = (
        frame[FEATURES].quantile(0.75) - frame[FEATURES].quantile(0.25)
    ).replace(0, np.nan)
    z = (frame[FEATURES] - med) / iqr
    dist = (z ** 2).sum(axis=1)
    return frame.loc[dist.idxmin(), FEATURES + [TARGET]]


def track_bounds(lo, hi, physical):
    margin = MARGIN_FRACTION * (hi - lo)
    pmin, pmax = physical
    return max(pmin, lo - margin), min(pmax, hi + margin)


def range_table(frame):
    """Rows = features; columns = slider range points."""
    rows = []
    for f in FEATURES:
        s = frame[f]
        tmin, tmax = track_bounds(float(s.min()), float(s.max()), PHYSICAL[f])
        rows.append(
            {
                "feature": f,
                "track_min": tmin,
                "observed_min": float(s.min()),
                "p05": float(s.quantile(0.05)),
                "median": float(s.median()),
                "p95": float(s.quantile(0.95)),
                "observed_max": float(s.max()),
                "track_max": tmax,
            }
        )
    return pd.DataFrame(rows).set_index("feature")


def build_baselines(clean):
    features = []
    for f in FEATURES:
        ranges = {}
        for t in WINE_TYPES:
            s = clean[clean[TYPE] == t][f]
            tmin, tmax = track_bounds(float(s.min()), float(s.max()), PHYSICAL[f])
            ranges[t] = {
                "min": round(float(s.min()), 6),
                "p05": round(float(s.quantile(0.05)), 6),
                "p95": round(float(s.quantile(0.95)), 6),
                "max": round(float(s.max()), 6),
                "track_min": round(tmin, 6),
                "track_max": round(tmax, 6),
                "physical_min": float(PHYSICAL[f][0]),
                "physical_max": float(PHYSICAL[f][1]),
            }
        features.append(
            {
                "key": API_KEY[f],
                "label": LABEL[f],
                "unit": UNIT[f],
                "group": GROUP[f],
                "step": STEP[f],
                "decimals": DECIMALS[f],
                "ranges": ranges,
            }
        )

    baselines = {}
    for t in WINE_TYPES:
        row = representative_row(clean[clean[TYPE] == t])
        baselines[t] = {
            "id": f"typical_{t}",
            "name": "Typical Vinho Verde Red" if t == "red" else "Typical Vinho Verde White",
            "source": "representative_row_post_dedupe",
            "values": {
                API_KEY[f]: round(float(row[f]), 6)
                for f in FEATURES
            },
            "reference_quality": int(row[TARGET]),
        }

    body = {
        "wine_types": WINE_TYPES,
        "features": features,
        "baselines": baselines,
    }
    digest = hashlib.sha256(
        json.dumps(body, sort_keys=True, separators=(",", ":")).encode("utf-8")
    ).hexdigest()[:16]
    version = f"sha256:{digest}"

    return {
        "schema_version": "1.0",
        "baselines_version": version,
        "wine_types": WINE_TYPES,
        "features": features,
        "baselines": baselines,
        "meta": {
            "stage": "phase2",
            "baselines_version": version,
            "range_source": "deduplicated data",
            "review_basis": "fixed high-tail thresholds",
            "margin_fraction": MARGIN_FRACTION,
            "note": (
                "Ranges and baselines only. modeled/readonly and model metrics "
                "are merged from model_meta.json by the API."
            ),
        },
    }


def write_baselines(clean, path="artifacts/baselines.json"):
    payload = build_baselines(clean)
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )
    return payload
