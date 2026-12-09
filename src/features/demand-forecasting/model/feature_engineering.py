from typing import List, Optional
import numpy as np
import pandas as pd
from .vietnam_calendar import build_calendar_feature_lookup

CATEGORICAL_FEATURES: List[str] = [
    "store_id",
    "sku_id",
    "category_id",
    "supplier_id",
    "abc_class",
    "xyz_class",
]

NUMERIC_FEATURES: List[str] = [
    "lag_14",
    "lag_21",
    "lag_28",
    "lag_35",
    "lag_364",
    "diff_lag_14_28",
    "rolling_mean_7",
    "rolling_mean_14",
    "rolling_mean_28",
    "rolling_mean_90",
    "rolling_std_14",
    "rolling_std_28",
    "rolling_max_28",
    "ewma_alpha_03",
    "trend_momentum_ratio",
    "day_of_week",
    "day_of_month",
    "week_of_year",
    "month",
    "is_weekend",
    "is_payday_window",
    "dow_sin",
    "dow_cos",
    "dom_sin",
    "dom_cos",
    "woy_sin",
    "woy_cos",
    "days_to_lunar_tet",
    "tet_countdown_intensity",
    "is_lunar_tet_closed",
    "is_major_holiday",
    "Selling_Price",
]

FEATURE_COLUMNS: List[str] = CATEGORICAL_FEATURES + NUMERIC_FEATURES


def build_leak_free_features(
    sales_df: pd.DataFrame,
    classification_df: Optional[pd.DataFrame] = None,
    horizon_days: int = 14,
) -> pd.DataFrame:
    df = sales_df.copy()
    df["date"] = pd.to_datetime(df["date"])
    df = df.sort_values(by=["store_id", "sku_id", "date"]).reset_index(drop=True)

    demand_col = "uncensored_demand" if "uncensored_demand" in df.columns else "sales"
    grouped_demand = df.groupby(["store_id", "sku_id"], sort=False)[demand_col]

    anchor_series = grouped_demand.shift(horizon_days)
    df["lag_14"] = anchor_series
    df["lag_21"] = grouped_demand.shift(horizon_days + 7)
    df["lag_28"] = grouped_demand.shift(horizon_days + 14)
    df["lag_35"] = grouped_demand.shift(horizon_days + 21)
    df["lag_364"] = grouped_demand.shift(364)
    df["diff_lag_14_28"] = df["lag_14"] - df["lag_28"]

    df["_anchor_demand"] = anchor_series
    anchor_grouped = df.groupby(["store_id", "sku_id"], sort=False)["_anchor_demand"]

    df["rolling_mean_7"] = anchor_grouped.rolling(7, min_periods=1).mean().reset_index(level=[0, 1], drop=True)
    df["rolling_mean_14"] = anchor_grouped.rolling(14, min_periods=1).mean().reset_index(level=[0, 1], drop=True)
    df["rolling_mean_28"] = anchor_grouped.rolling(28, min_periods=1).mean().reset_index(level=[0, 1], drop=True)
    df["rolling_mean_90"] = anchor_grouped.rolling(90, min_periods=1).mean().reset_index(level=[0, 1], drop=True)
    df["rolling_std_14"] = anchor_grouped.rolling(14, min_periods=2).std().reset_index(level=[0, 1], drop=True).fillna(0.0)
    df["rolling_std_28"] = anchor_grouped.rolling(28, min_periods=2).std().reset_index(level=[0, 1], drop=True).fillna(0.0)
    df["rolling_max_28"] = anchor_grouped.rolling(28, min_periods=1).max().reset_index(level=[0, 1], drop=True)
    df["ewma_alpha_03"] = anchor_grouped.ewm(alpha=0.30, adjust=False).mean().reset_index(level=[0, 1], drop=True)
    df["trend_momentum_ratio"] = df["rolling_mean_7"] / (df["rolling_mean_28"] + 1e-5)
    df = df.drop(columns=["_anchor_demand"])

    calendar_df = build_calendar_feature_lookup(df["date"])
    df = df.merge(calendar_df, on="date", how="left")

    if classification_df is not None and not classification_df.empty:
        cls_cols = classification_df[["store_id", "sku_id", "abc_class", "xyz_class"]].drop_duplicates()
        df = df.merge(cls_cols, on=["store_id", "sku_id"], how="left")
        df["abc_class"] = df["abc_class"].fillna("C")
        df["xyz_class"] = df["xyz_class"].fillna("Y")
    else:
        df["abc_class"] = "B"
        df["xyz_class"] = "Y"

    if "Selling_Price" not in df.columns:
        df["Selling_Price"] = df["selling_price"] if "selling_price" in df.columns else 50000

    for cat_col in CATEGORICAL_FEATURES:
        df[cat_col] = df[cat_col].astype("category")

    return df


def append_future_horizon_rows(
    history_df: pd.DataFrame,
    cutoff_date: str,
    horizon_days: int = 14,
) -> pd.DataFrame:
    df = history_df.copy()
    df["date"] = pd.to_datetime(df["date"])
    cutoff_ts = pd.to_datetime(cutoff_date)
    strict_history = df[df["date"] <= cutoff_ts].copy()

    static_cols = [
        col for col in [
            "store_id",
            "store",
            "sku_id",
            "item",
            "category_id",
            "category_name",
            "product_name",
            "unit_name",
            "supplier_id",
            "Selling_Price",
            "Unit_Cost",
        ]
        if col in strict_history.columns
    ]
    latest_metadata = (
        strict_history.sort_values("date")
        .groupby(["store_id", "sku_id"], as_index=False)
        .last()[static_cols]
    )

    future_dates = pd.date_range(
        start=cutoff_ts + pd.Timedelta(days=1),
        end=cutoff_ts + pd.Timedelta(days=horizon_days),
        freq="D",
    )
    future_date_df = pd.DataFrame({"date": future_dates, "_join_key": 1})
    latest_metadata["_join_key"] = 1
    future_grid = latest_metadata.merge(future_date_df, on="_join_key").drop(columns=["_join_key"])
    future_grid["sales"] = np.nan

    combined = pd.concat([strict_history, future_grid], ignore_index=True)
    return combined.sort_values(by=["store_id", "sku_id", "date"]).reset_index(drop=True)
