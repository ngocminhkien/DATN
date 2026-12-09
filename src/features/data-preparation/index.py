import os
import sys
from pathlib import Path

FEATURE_DIR = Path(__file__).resolve().parent
if str(FEATURE_DIR) not in sys.path:
    sys.path.insert(0, str(FEATURE_DIR))

import pandas as pd

try:
    from .download_and_clean import (
        load_or_generate_raw_data,
        clean_raw_data,
        generate_synthetic_raw_data,
        run_download_and_clean,
        KAGGLE_COMPETITION_SLUG,
        KAGGLE_DOWNLOAD_COMMAND,
        KAGGLE_COMPETITION_URL
    )
    from .enrich_and_localize import (
        get_vietnam_sku_catalog,
        apply_day_preserving_time_shift,
        enrich_dataset,
        save_processed_parquet,
        run_enrich_and_localize
    )
except ImportError:
    from download_and_clean import (
        load_or_generate_raw_data,
        clean_raw_data,
        generate_synthetic_raw_data,
        run_download_and_clean,
        KAGGLE_COMPETITION_SLUG,
        KAGGLE_DOWNLOAD_COMMAND,
        KAGGLE_COMPETITION_URL
    )
    from enrich_and_localize import (
        get_vietnam_sku_catalog,
        apply_day_preserving_time_shift,
        enrich_dataset,
        save_processed_parquet,
        run_enrich_and_localize
    )

def run_data_preparation_pipeline(
    raw_data_path: str = "data/raw/train.csv",
    output_path: str = "data/processed/daily_sales_enriched.parquet",
    days_shift: int = 4018
) -> pd.DataFrame:
    clean_df = run_download_and_clean(raw_data_path=raw_data_path)
    enriched_df = run_enrich_and_localize(
        clean_df=clean_df,
        output_path=output_path,
        days_shift=days_shift
    )
    return enriched_df

__all__ = [
    "load_or_generate_raw_data",
    "clean_raw_data",
    "generate_synthetic_raw_data",
    "run_download_and_clean",
    "get_vietnam_sku_catalog",
    "apply_day_preserving_time_shift",
    "enrich_dataset",
    "save_processed_parquet",
    "run_enrich_and_localize",
    "run_data_preparation_pipeline",
    "KAGGLE_COMPETITION_SLUG",
    "KAGGLE_DOWNLOAD_COMMAND",
    "KAGGLE_COMPETITION_URL"
]
