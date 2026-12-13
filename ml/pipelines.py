from sklearn.dummy import DummyRegressor
from sklearn.ensemble import (
    AdaBoostRegressor,
    ExtraTreesRegressor,
    GradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR, NuSVR
from sklearn.tree import DecisionTreeRegressor

try:
    from xgboost import XGBRegressor
except ImportError:  # pragma: no cover - optional dependency
    XGBRegressor = None

SEED = 42


# --- Reference models -------------------------------------------------------


def make_dummy():
    return DummyRegressor(strategy="mean")


def make_linear():
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("model", LinearRegression()),
        ]
    )


def make_ridge(alpha=1.0):
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("model", Ridge(alpha=alpha)),
        ]
    )


def make_lasso(alpha=0.001):
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("model", Lasso(alpha=alpha, max_iter=20000, random_state=SEED)),
        ]
    )


# --- Neighbors --------------------------------------------------------------


def make_knn(n_neighbors=15, weights="uniform", p=2):
    return Pipeline(
        [
            ("scale", StandardScaler()),
            (
                "model",
                KNeighborsRegressor(
                    n_neighbors=n_neighbors,
                    weights=weights,
                    p=p,
                    n_jobs=1,
                ),
            ),
        ]
    )


# --- Trees ------------------------------------------------------------------


def make_tree(max_depth=None, min_samples_leaf=1, max_features=1.0):
    return DecisionTreeRegressor(
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        max_features=max_features,
        random_state=SEED,
    )


def make_random_forest(
    n_estimators=300,
    max_depth=None,
    min_samples_leaf=1,
    max_features=1.0,
):
    return RandomForestRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        max_features=max_features,
        random_state=SEED,
        n_jobs=1,
    )


def make_extra_trees(
    n_estimators=300,
    max_depth=None,
    min_samples_leaf=1,
    max_features=1.0,
    min_samples_split=2,
):
    return ExtraTreesRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        max_features=max_features,
        min_samples_split=min_samples_split,
        random_state=SEED,
        n_jobs=1,
    )


# --- Boosting ---------------------------------------------------------------


def make_gradient_boosting(
    n_estimators=200,
    learning_rate=0.05,
    max_depth=2,
    min_samples_leaf=3,
    subsample=1.0,
):
    return GradientBoostingRegressor(
        n_estimators=n_estimators,
        learning_rate=learning_rate,
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        subsample=subsample,
        random_state=SEED,
    )


def make_adaboost(
    n_estimators=200,
    learning_rate=0.05,
    max_depth=3,
):
    return AdaBoostRegressor(
        estimator=DecisionTreeRegressor(max_depth=max_depth, random_state=SEED),
        n_estimators=n_estimators,
        learning_rate=learning_rate,
        random_state=SEED,
    )


def make_xgboost(
    n_estimators=300,
    learning_rate=0.05,
    max_depth=3,
    subsample=0.9,
    colsample_bytree=0.9,
    reg_lambda=1.0,
):
    if XGBRegressor is None:
        raise ImportError("xgboost is not installed")
    return XGBRegressor(
        n_estimators=n_estimators,
        learning_rate=learning_rate,
        max_depth=max_depth,
        subsample=subsample,
        colsample_bytree=colsample_bytree,
        reg_lambda=reg_lambda,
        objective="reg:squarederror",
        tree_method="hist",
        random_state=SEED,
        n_jobs=1,
        verbosity=0,
    )


# --- Kernel support vector machines ----------------------------------------


def make_svr(C=3.0, epsilon=0.1, gamma="scale"):
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("model", SVR(C=C, epsilon=epsilon, gamma=gamma)),
        ]
    )


def make_nusvr(nu=0.5, C=3.0, gamma="scale"):
    return Pipeline(
        [
            ("scale", StandardScaler()),
            ("model", NuSVR(nu=nu, C=C, gamma=gamma)),
        ]
    )


# --- Phase 4 diagnostic model ----------------------------------------------


def make_diagnostic_rf():
    return RandomForestRegressor(
        n_estimators=300,
        min_samples_leaf=3,
        random_state=SEED,
        n_jobs=-1,
    )
