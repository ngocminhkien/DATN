import argparse
import importlib.util
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.shared.storage import SupplyChainStore


def load_package(pkg_name: str, folder_name: str):
    pkg_dir = ROOT_DIR / "src" / "features" / folder_name
    spec = importlib.util.spec_from_file_location(
        pkg_name,
        pkg_dir / "__init__.py",
        submodule_search_locations=[str(pkg_dir)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[pkg_name] = module
    spec.loader.exec_module(module)
    return module


def parse_cli_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Execute Sprint 3 Stochastic Replenishment and Requisition Pipeline")
    parser.add_argument("--processed-dir", type=str, default="data/processed")
    parser.add_argument("--cutoff-date", type=str, default="2026-10-31")
    return parser.parse_args()


def main() -> None:
    args = parse_cli_arguments()
    processed_dir = Path(args.processed_dir)
    replenishment_pkg = load_package("inventory_replenishment", "inventory-replenishment")
    requisition_pkg = load_package("purchase_requisition", "purchase-requisition")

    plan_df, summary = replenishment_pkg.run_replenishment_pipeline(
        sales_parquet_path=str(processed_dir / "daily_sales_enriched.parquet"),
        abc_xyz_parquet_path=str(processed_dir / "abc_xyz_classification.parquet"),
        forecast_parquet_path=str(processed_dir / "forecast_results_detail.parquet"),
        leaderboard_parquet_path=str(processed_dir / "sku_model_leaderboard.parquet"),
        output_dir=str(processed_dir),
        cutoff_date=args.cutoff_date,
    )

    pr_headers_df, pr_items_df = requisition_pkg.run_requisition_generation(
        replenishment_parquet_path=str(processed_dir / "replenishment_plan_rop.parquet"),
        output_dir=str(processed_dir),
        cutoff_date=args.cutoff_date,
    )

    store = SupplyChainStore(db_path=str(processed_dir / "supply_chain.db"))
    store.seed_from_processed_parquets(processed_dir=str(processed_dir), force_reseed=True)

    print("=== STOCHASTIC REPLENISHMENT SUMMARY ===")
    print(json.dumps(summary, indent=2))
    print(f"\n=== TOP 5 REPLENISHMENT RECOMMENDATIONS ({len(plan_df):,} total SKUs) ===")
    print(plan_df.head(5)[["store_id", "sku_id", "matrix_class", "inventory_position", "safety_stock", "reorder_point", "recommended_order_qty", "stock_alert_status"]])
    print(f"\n=== PURCHASE REQUISITIONS GENERATED: {len(pr_headers_df)} PRs | {len(pr_items_df)} Line Items ===")
    if not pr_headers_df.empty:
        print(pr_headers_df.head(5)[["pr_code", "location_id", "supplier_id", "total_skus", "total_cases", "total_order_value_vnd", "status"]])


if __name__ == "__main__":
    main()
