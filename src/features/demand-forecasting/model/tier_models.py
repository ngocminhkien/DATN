import warnings
from typing import Dict, Tuple
import numpy as np
import pandas as pd
from lightgbm import LGBMRegressor
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from .feature_engineering import CATEGORICAL_FEATURES, FEATURE_COLUMNS


def predict_tier1_seasonal_ma(
    history_df: pd.DataFrame,
    target_df: pd.DataFrame,
    cutoff_date: str,
) -> np.ndarray:
    cutoff_ts = pd.to_datetime(cutoff_date)
    hist = history_df.copy()
    hist["date"] = pd.to_datetime(hist["date"])
    hist = hist[hist["date"] <= cutoff_ts].sort_values("date")

    demand_col = "uncensored_demand" if "uncensored_demand" in hist.columns else "sales"
    hist["weekday"] = hist["date"].dt.day_of_week

    recent_28 = hist[hist["date"] >= cutoff_ts - pd.Timedelta(days=27)]
    weekday_means = (
        recent_28.groupby(["store_id", "sku_id", "weekday"], as_index=False)[demand_col]
        .mean()
        .rename(columns={demand_col: "_sma4w_pred"})
    )
    series_fallback = (
        recent_28.groupby(["store_id", "sku_id"], as_index=False)[demand_col]
        .mean()
        .rename(columns={demand_col: "_fallback_pred"})
    )

    tgt = target_df[["store_id", "sku_id", "date"]].copy()
    tgt["date"] = pd.to_datetime(tgt["date"])
    tgt["weekday"] = tgt["date"].dt.day_of_week

    merged = tgt.merge(weekday_means, on=["store_id", "sku_id", "weekday"], how="left")
    merged = merged.merge(series_fallback, on=["store_id", "sku_id"], how="left")
    preds = merged["_sma4w_pred"].fillna(merged["_fallback_pred"]).fillna(0.0).to_numpy(dtype=float)
    return np.clip(np.round(preds, 2), 0.0, None)


def fit_predict_single_holt_winters(series_values: np.ndarray, horizon_days: int) -> np.ndarray:
    if len(series_values) < 28 or float(np.std(series_values)) < 1e-6:
        fallback_val = max(0.0, float(np.mean(series_values[-7:]))) if len(series_values) > 0 else 0.0
        return np.full(horizon_days, round(fallback_val, 2), dtype=float)

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            model = ExponentialSmoothing(
                series_values,
                trend="add",
                damped_trend=True,
                seasonal="add",
                seasonal_periods=7,
                initialization_method="heuristic",
            )
            fitted = model.fit(
                smoothing_level=0.20,
                smoothing_trend=0.05,
                smoothing_seasonal=0.15,
                damping_trend=0.92,
                optimized=False,
            )
            forecast_vals = fitted.forecast(horizon_days)
        return np.clip(np.round(np.asarray(forecast_vals, dtype=float), 2), 0.0, None)
    except Exception:
        fallback_val = max(0.0, float(np.mean(series_values[-14:])))
        return np.full(horizon_days, round(fallback_val, 2), dtype=float)


def predict_tier2_holt_winters(
    history_df: pd.DataFrame,
    target_df: pd.DataFrame,
    cutoff_date: str,
    horizon_days: int = 14,
) -> np.ndarray:
    cutoff_ts = pd.to_datetime(cutoff_date)
    hist = history_df.copy()
    hist["date"] = pd.to_datetime(hist["date"])
    hist = hist[(hist["date"] <= cutoff_ts) & (hist["date"] >= cutoff_ts - pd.Timedelta(days=181))]
    hist = hist.sort_values(["store_id", "sku_id", "date"])

    demand_col = "uncensored_demand" if "uncensored_demand" in hist.columns else "sales"

    forecast_lookup: Dict[Tuple[str, str], np.ndarray] = {}
    for (store_id, sku_id), grp in hist.groupby(["store_id", "sku_id"], sort=False):
        vals = grp[demand_col].to_numpy(dtype=float)
        forecast_lookup[(str(store_id), str(sku_id))] = fit_predict_single_holt_winters(vals, horizon_days)

    tgt = target_df[["store_id", "sku_id", "date"]].copy()
    tgt["date"] = pd.to_datetime(tgt["date"])
    step_offsets = (tgt["date"] - cutoff_ts).dt.days.to_numpy() - 1

    preds = np.zeros(len(tgt), dtype=float)
    store_ids = tgt["store_id"].astype(str).to_numpy()
    sku_ids = tgt["sku_id"].astype(str).to_numpy()

    for idx in range(len(tgt)):
        key = (store_ids[idx], sku_ids[idx])
        step = int(step_offsets[idx])
        series_preds = forecast_lookup.get(key)
        if series_preds is not None and 0 <= step < len(series_preds):
            preds[idx] = series_preds[step]
    return preds


def build_lightgbm_regressor(objective: str, alpha: float = 0.5) -> LGBMRegressor:
    params = {
        "n_estimators": 120,
        "learning_rate": 0.07,
        "num_leaves": 31,
        "max_depth": 6,
        "max_bin": 63,
        "min_child_samples": 30,
        "subsample": 0.80,
        "subsample_freq": 1,
        "colsample_bytree": 0.80,
        "random_state": 42,
        "n_jobs": -1,
        "verbose": -1,
    }
    if objective == "quantile":
        params["objective"] = "quantile"
        params["alpha"] = alpha
    else:
        params["objective"] = objective
    return LGBMRegressor(**params)


def train_and_predict_tier3_lightgbm(
    train_features_df: pd.DataFrame,
    target_features_df: pd.DataFrame,
) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
    demand_col = "uncensored_demand" if "uncensored_demand" in train_features_df.columns else "sales"
    valid_train = train_features_df.dropna(subset=[demand_col, "lag_14"]).copy()

    x_train = valid_train[FEATURE_COLUMNS].copy()
    y_train = valid_train[demand_col].to_numpy(dtype=float)
    x_target = target_features_df[FEATURE_COLUMNS].copy()

    for col in CATEGORICAL_FEATURES:
        categories = x_train[col].cat.categories
        x_target[col] = pd.Categorical(x_target[col], categories=categories)

    model_p50 = build_lightgbm_regressor(objective="regression_l1")
    model_p10 = build_lightgbm_regressor(objective="quantile", alpha=0.10)
    model_p90 = build_lightgbm_regressor(objective="quantile", alpha=0.90)

    model_p50.fit(x_train, y_train)
    model_p10.fit(x_train, y_train)
    model_p90.fit(x_train, y_train)

    raw_p50 = np.clip(model_p50.predict(x_target), 0.0, None)
    raw_p10 = np.clip(model_p10.predict(x_target), 0.0, None)
    raw_p90 = np.clip(model_p90.predict(x_target), 0.0, None)

    p50 = np.round(raw_p50, 2)
    p10 = np.round(np.minimum(raw_p10, p50), 2)
    p90 = np.round(np.maximum(raw_p90, p50), 2)
    return p10, p50, p90
