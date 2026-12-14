import json
from pathlib import Path
from typing import Dict
import pandas as pd
from ..model.stochastic_replenishment import calculate_replenishment_plan


def summarize_replenishment_plan(plan_df: pd.DataFrame) -> Dict[str, object]:
    alert_counts = plan_df["stock_alert_status"].value_counts().to_dict()
    return {
        "totalSkusEvaluated": int(len(plan_df)),
        "criticalStockoutRiskCount": int(alert_counts.get("CRITICAL", 0)),
        "warningReorderNowCount": int(alert_counts.get("WARNING", 0)),
        "healthyStockCount": int(alert_counts.get("HEALTHY", 0)),
        "overstockCount": int(alert_counts.get("OVERSTOCK", 0)),
        "skusRequiringOrderCount": int((plan_df["recommended_order_qty"] > 0).sum()),
        "totalRecommendedUnits": int(plan_df["recommended_order_qty"].sum()),
        "totalRecommendedCases": int(plan_df["recommended_cases"].sum()),
        "totalRecommendedPurchaseValueVnd": int(plan_df["estimated_order_value_vnd"].sum()),
        "averageDaysOfSupply": round(float(plan_df["days_of_supply"].mean()), 2),
    }


def run_replenishment_pipeline(
    sales_parquet_path: str = "data/processed/daily_sales_enriched.parquet",
    abc_xyz_parquet_path: str = "data/processed/abc_xyz_classification.parquet",
    forecast_parquet_path: str = "data/processed/forecast_results_detail.parquet",
    leaderboard_parquet_path: str = "data/processed/sku_model_leaderboard.parquet",
    output_dir: str = "data/processed",
    cutoff_date: str = "2026-10-31",
) -> tuple[pd.DataFrame, Dict[str, object]]:
    sales_df = pd.read_parquet(sales_parquet_path)
    abc_xyz_df = pd.read_parquet(abc_xyz_parquet_path)
    forecast_df = pd.read_parquet(forecast_parquet_path)
    leaderboard_df = pd.read_parquet(leaderboard_parquet_path)

    plan_df = calculate_replenishment_plan(
        sales_df=sales_df,
        abc_xyz_df=abc_xyz_df,
        forecast_df=forecast_df,
        leaderboard_df=leaderboard_df,
        cutoff_date=cutoff_date,
    )
    summary = summarize_replenishment_plan(plan_df)

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    plan_df.to_parquet(
        out_path / "replenishment_plan_rop.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    (out_path / "replenishment_summary.json").write_text(
        json.dumps(summary, indent=2),
        encoding="utf-8",
    )
    return plan_df, summary
