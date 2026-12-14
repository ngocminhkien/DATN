from pathlib import Path
from typing import Tuple
import pandas as pd
from ..model.requisition_aggregator import aggregate_requisitions_from_plan


def run_requisition_generation(
    replenishment_parquet_path: str = "data/processed/replenishment_plan_rop.parquet",
    output_dir: str = "data/processed",
    run_id: str = "seed-run-001",
    created_by: str = "planner_minhkien",
    cutoff_date: str = "2026-10-31",
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    plan_df = pd.read_parquet(replenishment_parquet_path)
    pr_headers_df, pr_items_df = aggregate_requisitions_from_plan(
        plan_df=plan_df,
        run_id=run_id,
        created_by=created_by,
        cutoff_date=cutoff_date,
    )

    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    pr_headers_df.to_parquet(
        out_path / "purchase_requisitions.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    pr_items_df.to_parquet(
        out_path / "purchase_requisition_items.parquet",
        engine="pyarrow",
        compression="snappy",
        index=False,
    )
    return pr_headers_df, pr_items_df
