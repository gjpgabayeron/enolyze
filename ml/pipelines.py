from sklearn.dummy import DummyRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

SEED = 42


def make_dummy():
    return DummyRegressor(strategy="mean")


def make_ridge(alpha=1.0):
    return Pipeline([
        ("scale", StandardScaler()),
        ("model", Ridge(alpha=alpha)),
    ])


def make_linear():
    return Pipeline([
        ("scale", StandardScaler()),
        ("model", LinearRegression()),
    ])


def make_diagnostic_rf():
    return RandomForestRegressor(
        n_estimators=300,
        min_samples_leaf=3,
        random_state=SEED,
        n_jobs=-1,
    )
