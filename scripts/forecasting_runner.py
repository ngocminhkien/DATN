import argparse
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CLASSIFICATION_DIR = ROOT_DIR / "src" / "features" / "catalog-classification"
FORECASTING_DIR = ROOT_DIR / "src" / "features" / "demand-forecasting"

for path_entry in (ROOT_DIR, CLASSIFICATION_DIR, FORECASTING_DIR):
    if str(path_entry) not in sys.path:
        sys.path.insert(0, str(path_entry))

import importlib.util


def load_module_from_dir(module_name: str, package_dir: Path):
    spec = importlib.util.spec_from_file_location(
        module_name,
        package_dir / "__init__.py",
        submodule_search_locations=[str(package_dir)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)
    return module


def parse_cli_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Execute Sprint 2 ABC-XYZ Classification and 3-Tier Forecasting Pipeline")
    parser.add_argument("--sales-path", type=str, default="data/processed/daily_sales_enriched.parquet")
    parser.add_argument("--output-dir", type=str, default="data/processed")
    parser.add_argument("--cutoff-date", type=str, default="2026-10-31")
    parser.add_argument("--horizon-days", type=int, default=14)
    parser.add_argument("--folds", type=int, default=4)
    parser.add_argument("--train-window-days", type=int, default=730)
    return parser.parse_args()


def main() -> None:
    args = parse_cli_arguments()
    catalog_pkg = load_module_from_dir("catalog_classification", CLASSIFICATION_DIR)
    forecast_pkg = load_module_from_dir("demand_forecasting", FORECASTING_DIR)

    classification_path = str(Path(args.output_dir) / "abc_xyz_classification.parquet")
    classified_df = catalog_pkg.run_abc_xyz_classification(
        input_parquet_path=args.sales_path,
        output_parquet_path=classification_path,
        cutoff_date=args.cutoff_date,
        window_days=365,
    )

    print("=== ABC-XYZ MATRIX DISTRIBUTION ===")
    print(classified_df["matrix_class"].value_counts().sort_index())

    _, _, future_df, benchmark_summary = forecast_pkg.run_forecasting_pipeline(
        sales_parquet_path=args.sales_path,
        classification_parquet_path=classification_path,
        output_dir=args.output_dir,
        cutoff_date=args.cutoff_date,
        horizon_days=args.horizon_days,
        num_folds=args.folds,
        train_window_days=args.train_window_days,
    )

    print("\n=== 3-TIER WALK-FORWARD BENCHMARK SUMMARY ===")
    print(json.dumps(benchmark_summary, indent=2))
    print(f"\n=== FUTURE FORECAST SAMPLE ({len(future_df):,} rows) ===")
    print(future_df.head(5)[["store_id", "sku_id", "target_date", "champion_model", "ai_bound_p10", "ai_forecast_p50", "ai_bound_p90"]])


if __name__ == "__main__":
    main()
