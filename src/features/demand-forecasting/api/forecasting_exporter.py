import json
import os
from pathlib import Path
from typing import Dict, Optional, Tuple
import pandas as pd
from ..model.walk_forward_benchmark import run_walk_forward_and_forecast


def run_forecasting_pipeline(
    sales_parquet_path: str = "data/processed/daily_sales_enriched.parquet",
    classification_parquet_path: str = "data/processed/abc_xyz_classification.parquet",
    output_dir: str = "data/processed",
    cutoff_date: str = "2026-10-31",
    horizon_days: int = 14,
    num_folds: int = 4,
    train_window_days: int = 730,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict[str, object]]:
    sales_df = pd.read_parquet(sales_parquet_path)
    classification_df: Optional[pd.DataFrame] = None
    if os.path.exists(classification_parquet_path):
        classification_df = pd.read_parquet(classification_parquet_path)

    validation_df, leaderboard_df, future_df, benchmark_summary = run_walk_forward_and_forecast(
        sales_df=sales_df,
        classification_df=classification_df,
        cutoff_date=cutoff_date,
        horizon_days=horizon_days,
        num_folds=num_folds,
        train_window_days=train_window_days,
    )

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)

    validation_df.to_parquet(
        out_path / "walk_forward_validation_results.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    leaderboard_df.to_parquet(
        out_path / "sku_model_leaderboard.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    future_df.to_parquet(
        out_path / "forecast_results_detail.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    (out_path / "benchmark_summary.json").write_text(
        json.dumps(benchmark_summary, indent=2),
        encoding="utf-8",
    )

    return validation_df, leaderboard_df, future_df, benchmark_summary
