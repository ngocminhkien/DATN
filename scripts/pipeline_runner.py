import argparse
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
FEATURE_DIR = ROOT_DIR / "src" / "features" / "data-preparation"

if str(FEATURE_DIR) not in sys.path:
    sys.path.insert(0, str(FEATURE_DIR))

from index import run_data_preparation_pipeline

def parse_cli_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Execute Shopping Demand Forecast Data Preparation Pipeline")
    parser.add_argument(
        "--raw-path",
        type=str,
        default="data/raw/train.csv",
        help="Path to raw input CSV file"
    )
    parser.add_argument(
        "--output-path",
        type=str,
        default="data/processed/daily_sales_enriched.parquet",
        help="Path to processed output Parquet file"
    )
    parser.add_argument(
        "--days-shift",
        type=int,
        default=4018,
        help="Day shift multiple of 7 to preserve weekday alignment"
    )
    return parser.parse_args()

def main() -> None:
    args = parse_cli_arguments()
    enriched_df = run_data_preparation_pipeline(
        raw_data_path=args.raw_path,
        output_path=args.output_path,
        days_shift=args.days_shift
    )
    print(f"\nPipeline successfully completed. Enriched records count: {len(enriched_df):,}")

if __name__ == "__main__":
    main()
