import sys
import importlib.util
from pathlib import Path
import pytest
import pandas as pd
import numpy as np

workspace_root = Path(__file__).resolve().parent.parent
feature_directory = workspace_root / "src" / "features" / "data-preparation"
raw_data_file = workspace_root / "data" / "raw" / "train.csv"
processed_parquet_file = workspace_root / "data" / "processed" / "daily_sales_enriched.parquet"

if str(workspace_root) not in sys.path:
    sys.path.insert(0, str(workspace_root))

if str(feature_directory) not in sys.path:
    sys.path.insert(0, str(feature_directory))

@pytest.fixture(scope="session")
def cleaner_module():
    target_path = feature_directory / "download_and_clean.py"
    if not target_path.exists():
        pytest.skip("download_and_clean.py is not available")
    spec = importlib.util.spec_from_file_location("download_and_clean", target_path)
    module = importlib.util.module_from_spec(spec)
    sys.modules["download_and_clean"] = module
    spec.loader.exec_module(module)
    return module

@pytest.fixture(scope="session")
def enricher_module():
    target_path = feature_directory / "enrich_and_localize.py"
    if not target_path.exists():
        pytest.skip("enrich_and_localize.py is not available")
    spec = importlib.util.spec_from_file_location("enrich_and_localize", target_path)
    module = importlib.util.module_from_spec(spec)
    sys.modules["enrich_and_localize"] = module
    spec.loader.exec_module(module)
    return module

@pytest.fixture(scope="session")
def raw_sales_dataframe(cleaner_module):
    if raw_data_file.exists():
        return pd.read_csv(raw_data_file)
    return cleaner_module.generate_synthetic_raw_data(str(raw_data_file))

@pytest.fixture(scope="session")
def cleaned_sales_dataframe(cleaner_module, raw_sales_dataframe):
    sample_records = raw_sales_dataframe.iloc[:7000].copy()
    return cleaner_module.clean_raw_data(sample_records)

@pytest.fixture(scope="session")
def enriched_sales_dataframe(enricher_module, cleaned_sales_dataframe):
    return enricher_module.enrich_dataset(cleaned_sales_dataframe)

@pytest.fixture(scope="session")
def processed_parquet_dataframe():
    if not processed_parquet_file.exists():
        pytest.skip("daily_sales_enriched.parquet is not yet generated")
    return pd.read_parquet(processed_parquet_file)

def test_raw_data_fallback_generation_creates_required_schema_columns(cleaner_module):
    isolated_target = workspace_root / "data" / "raw" / "train_validation_sample.csv"
    generated_dataframe = cleaner_module.generate_synthetic_raw_data(str(isolated_target))
    expected_columns = ["date", "store", "item", "sales"]
    assert all(column in generated_dataframe.columns for column in expected_columns)
    if isolated_target.exists():
        isolated_target.unlink()

def test_raw_data_records_exceed_minimum_row_count_threshold(raw_sales_dataframe):
    assert len(raw_sales_dataframe) >= 1000

def test_raw_data_dates_parse_without_nat_errors(raw_sales_dataframe):
    parsed_dates = pd.to_datetime(raw_sales_dataframe["date"], errors="coerce")
    assert parsed_dates.isna().sum() == 0

def test_data_cleaning_pipeline_eliminates_null_records(cleaner_module):
    invalid_records = pd.DataFrame({
        "date": ["2013-01-01", "invalid_date_entry", "2013-01-02", "2013-01-03", None],
        "store": [1, 1, 2, None, 3],
        "item": [1, 2, 3, 4, None],
        "sales": [15, 20, -5, None, 10]
    })
    cleaned_records = cleaner_module.clean_raw_data(invalid_records)
    assert cleaned_records.isna().sum().sum() == 0
    assert (cleaned_records["sales"] >= 0).all()

def test_data_cleaning_pipeline_removes_composite_key_duplicates(cleaner_module):
    duplicate_records = pd.DataFrame({
        "date": ["2013-01-01", "2013-01-01", "2013-01-02"],
        "store": [1, 1, 1],
        "item": [1, 1, 1],
        "sales": [10, 20, 30]
    })
    cleaned_records = cleaner_module.clean_raw_data(duplicate_records)
    assert len(cleaned_records) == 2

def test_enriched_dataset_contains_all_ten_canonical_columns(enriched_sales_dataframe):
    expected_canonical_columns = [
        "date",
        "store_id",
        "sku_id",
        "category_name",
        "product_name",
        "sales",
        "Unit_Cost",
        "Selling_Price",
        "Supplier_Lead_Time_Days",
        "Current_Stock"
    ]
    for column_name in expected_canonical_columns:
        assert column_name in enriched_sales_dataframe.columns

def test_enriched_dataset_column_datatypes_conform_to_schema(enriched_sales_dataframe):
    assert pd.api.types.is_datetime64_any_dtype(enriched_sales_dataframe["date"])
    assert pd.api.types.is_integer_dtype(enriched_sales_dataframe["sales"])
    assert pd.api.types.is_numeric_dtype(enriched_sales_dataframe["Unit_Cost"])
    assert pd.api.types.is_numeric_dtype(enriched_sales_dataframe["Selling_Price"])
    assert pd.api.types.is_numeric_dtype(enriched_sales_dataframe["Supplier_Lead_Time_Days"])
    assert pd.api.types.is_numeric_dtype(enriched_sales_dataframe["Current_Stock"])

def test_sales_volume_strictly_non_negative_boundary(enriched_sales_dataframe):
    assert (enriched_sales_dataframe["sales"] >= 0).all()

def test_unit_cost_strictly_positive_boundary(enriched_sales_dataframe):
    assert (enriched_sales_dataframe["Unit_Cost"] > 0).all()

def test_selling_price_strictly_exceeds_unit_cost_invariant(enriched_sales_dataframe):
    assert (enriched_sales_dataframe["Selling_Price"] > enriched_sales_dataframe["Unit_Cost"]).all()

def test_gross_margin_percentage_falls_within_retail_bounds(enriched_sales_dataframe):
    gross_margin = (
        enriched_sales_dataframe["Selling_Price"] - enriched_sales_dataframe["Unit_Cost"]
    ) / enriched_sales_dataframe["Selling_Price"]
    assert (gross_margin > 0.0).all()
    assert (gross_margin < 1.0).all()

def test_supplier_lead_time_days_satisfies_minimum_boundary_of_one(enriched_sales_dataframe):
    assert (enriched_sales_dataframe["Supplier_Lead_Time_Days"] >= 1.0).all()

def test_current_stock_quantity_strictly_non_negative_boundary(enriched_sales_dataframe):
    assert (enriched_sales_dataframe["Current_Stock"] >= 0).all()

def test_zero_null_or_missing_values_across_all_enriched_columns(enriched_sales_dataframe):
    assert enriched_sales_dataframe.isna().sum().sum() == 0

def test_selling_price_bounds_align_with_vietnamese_dong_currency(enriched_sales_dataframe):
    assert enriched_sales_dataframe["Selling_Price"].min() >= 4000
    assert enriched_sales_dataframe["Selling_Price"].max() <= 1000000

def test_modulo_seven_day_of_week_alignment_preserves_weekly_seasonality(cleaned_sales_dataframe, enriched_sales_dataframe):
    source_days = cleaned_sales_dataframe["date"].dt.dayofweek.values
    shifted_days = enriched_sales_dataframe["date"].dt.dayofweek.values
    assert (source_days == shifted_days).all()
    delta_days = (enriched_sales_dataframe["date"] - cleaned_sales_dataframe["date"]).dt.days
    assert (delta_days % 7 == 0).all()

def test_time_shift_starts_from_canonical_target_baseline_year(enriched_sales_dataframe):
    target_baseline_threshold = pd.to_datetime("2024-01-01")
    assert enriched_sales_dataframe["date"].min() >= target_baseline_threshold

def test_fifty_skus_properly_distributed_across_three_categories(enriched_sales_dataframe):
    unique_skus = enriched_sales_dataframe["sku_id"].nunique()
    unique_categories = enriched_sales_dataframe["category_name"].nunique()
    assert unique_skus == 50
    assert unique_categories == 3
    skus_per_category = enriched_sales_dataframe.groupby("category_name")["sku_id"].nunique()
    assert (skus_per_category >= 10).all()

def test_sku_to_product_name_mapping_is_deterministic_bijection(enriched_sales_dataframe):
    names_per_sku = enriched_sales_dataframe.groupby("sku_id")["product_name"].nunique()
    assert names_per_sku.max() == 1
    assert (enriched_sales_dataframe["product_name"].str.len() > 0).all()

def test_store_identifiers_correctly_mapped_from_raw_stores(cleaned_sales_dataframe, enriched_sales_dataframe):
    raw_store_count = cleaned_sales_dataframe["store"].nunique()
    enriched_store_count = enriched_sales_dataframe["store_id"].nunique()
    assert raw_store_count == enriched_store_count

def test_supplier_lead_time_distribution_characteristics_by_category(enriched_sales_dataframe):
    category_mean_lead_times = enriched_sales_dataframe.groupby("category_name")["Supplier_Lead_Time_Days"].mean()
    assert (category_mean_lead_times >= 1.0).all()

def test_processed_parquet_artifact_readable_with_pyarrow(processed_parquet_dataframe):
    assert len(processed_parquet_dataframe) > 0

def test_processed_parquet_row_count_exceeds_production_scale(processed_parquet_dataframe):
    assert len(processed_parquet_dataframe) >= 500000

def test_processed_parquet_zero_null_audit(processed_parquet_dataframe):
    assert processed_parquet_dataframe.isna().sum().sum() == 0

def test_processed_parquet_adheres_to_strict_margin_invariant(processed_parquet_dataframe):
    assert (processed_parquet_dataframe["Selling_Price"] > processed_parquet_dataframe["Unit_Cost"]).all()

def test_processed_parquet_lead_time_invariant(processed_parquet_dataframe):
    assert (processed_parquet_dataframe["Supplier_Lead_Time_Days"] >= 1.0).all()

def test_processed_parquet_current_stock_non_negative_invariant(processed_parquet_dataframe):
    assert (processed_parquet_dataframe["Current_Stock"] >= 0).all()
