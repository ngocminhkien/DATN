from typing import Dict, Tuple
import numpy as np
import pandas as pd

SERVICE_LEVEL_POLICY_MAP: Dict[str, Tuple[float, float]] = {
    "AX": (0.990, 2.326),
    "AY": (0.980, 2.054),
    "AZ": (0.960, 1.751),
    "BX": (0.950, 1.645),
    "BY": (0.950, 1.645),
    "BZ": (0.920, 1.405),
    "CX": (0.900, 1.282),
    "CY": (0.900, 1.282),
    "CZ": (0.900, 1.282),
}


def lookup_service_policy(matrix_class: str) -> Tuple[float, float]:
    return SERVICE_LEVEL_POLICY_MAP.get(matrix_class, (0.900, 1.282))


def assign_xyz_tier(cv_value: float) -> str:
    if cv_value <= 0.50:
        return "X"
    if cv_value <= 1.00:
        return "Y"
    return "Z"


def assign_abc_tier(previous_cumulative_share: float) -> str:
    if previous_cumulative_share < 0.80:
        return "A"
    if previous_cumulative_share < 0.95:
        return "B"
    return "C"


def classify_abc_xyz_matrix(
    sales_df: pd.DataFrame,
    cutoff_date: str = "2026-10-31",
    window_days: int = 365,
) -> pd.DataFrame:
    df = sales_df.copy()
    df["date"] = pd.to_datetime(df["date"])
    cutoff_ts = pd.to_datetime(cutoff_date)
    start_ts = cutoff_ts - pd.Timedelta(days=window_days - 1)

    history_slice = df[(df["date"] >= start_ts) & (df["date"] <= cutoff_ts)]
    if history_slice.empty:
        raise ValueError(f"No historical sales records found between {start_ts.date()} and {cutoff_ts.date()}.")

    demand_column = "uncensored_demand" if "uncensored_demand" in history_slice.columns else "sales"
    revenue_column = "revenue_vnd" if "revenue_vnd" in history_slice.columns else "sales"

    grouped = (
        history_slice.groupby(["store_id", "sku_id"], as_index=False)
        .agg(
            category_id=("category_id", "first"),
            category_name=("category_name", "first"),
            product_name=("product_name", "first"),
            supplier_id=("supplier_id", "first"),
            total_revenue_vnd=(revenue_column, "sum"),
            mean_daily_demand=(demand_column, "mean"),
            std_daily_demand=(demand_column, "std"),
            observation_days=(demand_column, "count"),
        )
    )

    grouped["std_daily_demand"] = grouped["std_daily_demand"].fillna(0.0)
    grouped["cv_value"] = grouped["std_daily_demand"] / np.maximum(grouped["mean_daily_demand"], 1e-6)
    grouped["xyz_class"] = grouped["cv_value"].apply(assign_xyz_tier)

    classified_frames = []
    for _, store_group in grouped.groupby("store_id", sort=True):
        sorted_group = store_group.sort_values(
            by=["total_revenue_vnd", "sku_id"],
            ascending=[False, True],
        ).copy()
        store_total_revenue = max(float(sorted_group["total_revenue_vnd"].sum()), 1.0)
        sorted_group["revenue_share_pct"] = (sorted_group["total_revenue_vnd"] / store_total_revenue) * 100.0
        cumulative_shares = (sorted_group["total_revenue_vnd"] / store_total_revenue).cumsum()
        previous_shares = cumulative_shares.shift(1, fill_value=0.0)
        sorted_group["cumulative_revenue_pct"] = cumulative_shares * 100.0
        sorted_group["abc_class"] = previous_shares.apply(assign_abc_tier)
        classified_frames.append(sorted_group)

    result = pd.concat(classified_frames, ignore_index=True)
    result["matrix_class"] = result["abc_class"] + result["xyz_class"]
    policies = result["matrix_class"].apply(lookup_service_policy)
    result["target_service_level"] = [policy[0] for policy in policies]
    result["z_score"] = [policy[1] for policy in policies]
    result["cutoff_date"] = cutoff_ts.strftime("%Y-%m-%d")

    result["total_revenue_vnd"] = result["total_revenue_vnd"].astype(np.int64)
    result["mean_daily_demand"] = result["mean_daily_demand"].round(4)
    result["std_daily_demand"] = result["std_daily_demand"].round(4)
    result["cv_value"] = result["cv_value"].round(4)
    result["revenue_share_pct"] = result["revenue_share_pct"].round(4)
    result["cumulative_revenue_pct"] = result["cumulative_revenue_pct"].round(4)

    column_order = [
        "store_id",
        "sku_id",
        "category_id",
        "category_name",
        "product_name",
        "supplier_id",
        "observation_days",
        "total_revenue_vnd",
        "revenue_share_pct",
        "cumulative_revenue_pct",
        "abc_class",
        "mean_daily_demand",
        "std_daily_demand",
        "cv_value",
        "xyz_class",
        "matrix_class",
        "target_service_level",
        "z_score",
        "cutoff_date",
    ]
    return result[column_order].sort_values(by=["store_id", "total_revenue_vnd"], ascending=[True, False]).reset_index(drop=True)
