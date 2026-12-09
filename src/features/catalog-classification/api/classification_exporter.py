import os
import pandas as pd
from ..model.abc_xyz_classifier import classify_abc_xyz_matrix


def run_abc_xyz_classification(
    input_parquet_path: str = "data/processed/daily_sales_enriched.parquet",
    output_parquet_path: str = "data/processed/abc_xyz_classification.parquet",
    cutoff_date: str = "2026-10-31",
    window_days: int = 365,
) -> pd.DataFrame:
    sales_df = pd.read_parquet(input_parquet_path)
    classified_df = classify_abc_xyz_matrix(
        sales_df=sales_df,
        cutoff_date=cutoff_date,
        window_days=window_days,
    )
    output_dir = os.path.dirname(output_parquet_path)
    if output_dir:
        os.makedirs(output_dir, exist_ok=True)
    classified_df.to_parquet(output_parquet_path, engine="pyarrow", compression="snappy", index=False)
    return classified_df
