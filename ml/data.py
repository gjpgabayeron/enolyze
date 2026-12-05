from pathlib import Path

import pandas as pd

from .config import DEFAULT_DATA_DIR, FEATURES, TARGET, TYPE


def load_raw(data_dir=DEFAULT_DATA_DIR):
    """Load the two raw UCI files and return the combined dataframe."""
    data_dir = Path(data_dir)
    red = pd.read_csv(data_dir / "winequality-red.csv", sep=";")
    white = pd.read_csv(data_dir / "winequality-white.csv", sep=";")

    red[TYPE] = "red"
    white[TYPE] = "white"

    combined = pd.concat([red, white], ignore_index=True)
    combined["is_red"] = (combined[TYPE] == "red").astype(int)
    return combined


def clean_data(combined):
    """Drop exact duplicate rows within a wine type."""
    return (
        combined.drop_duplicates(
            subset=FEATURES + [TARGET, TYPE],
            keep="first",
        )
        .reset_index(drop=True)
    )


def load_clean(data_dir=DEFAULT_DATA_DIR):
    """Load raw data and return the cleaned dataframe."""
    return clean_data(load_raw(data_dir))
