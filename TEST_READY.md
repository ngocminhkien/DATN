# Test Suite Readiness Report (TEST_READY.md)
## Sprint 1 Data Pipeline Automated Test Suite

- **Author**: `test_writer_1`
- **Date**: 2026-11-02
- **Status**: READY
- **Target Suite**: `tests/test_data_pipeline.py`
- **Total Test Cases**: 27
- **Test Framework**: `pytest`

---

## 1. Test Execution Command

Run the automated test suite using either of the following commands:

```powershell
& "C:\Users\Ngoc Minh Kien\AppData\Local\Programs\Python\Python312\python.exe" -m pytest tests/test_data_pipeline.py -v
```

Or when Python is available in PATH:

```powershell
pytest tests/test_data_pipeline.py -v
```

To run with code coverage report:

```powershell
& "C:\Users\Ngoc Minh Kien\AppData\Local\Programs\Python\Python312\python.exe" -m pytest tests/test_data_pipeline.py --cov=src/features/data-preparation -v
```

---

## 2. Test Architecture & Tier Breakdown

The test suite is structured across 4 rigorous tiers of verification:

| Tier | Category | Focus | Test Count |
| :--- | :--- | :--- | :---: |
| **Tier 1** | Feature Coverage | Raw generator, date parsing, cleaning, schema contract, data types | 7 |
| **Tier 2** | Boundary & Corner Cases | Non-negative sales, strict margin ($0 < \text{Cost} < \text{Price}$), lead time $\ge 1.0$, stock $\ge 0$, zero nulls | 8 |
| **Tier 3** | Cross-Feature Combinations | Modulo-7 weekday preservation ($\Delta t \equiv 0 \pmod 7$), 50 SKUs across 3 categories, bijection, store mapping | 6 |
| **Tier 4** | Real-World Workload & Parquet Validity | Parquet schema, row count scale, null audit, margin invariants on disk | 6 |
| **Total** | | | **27** |

---

## 3. Comprehensive Inventory of Test Cases

### Tier 1: Feature Coverage (7 tests)
1. `test_raw_data_fallback_generation_creates_required_schema_columns`
   - Verifies fallback synthetic data generator produces the 4 canonical columns: `date, store, item, sales`.
2. `test_raw_data_records_exceed_minimum_row_count_threshold`
   - Verifies raw dataset contains sufficient volume for statistical stability ($\ge 1,000$ records).
3. `test_raw_data_dates_parse_without_nat_errors`
   - Verifies all date strings conform to valid dates without NaT conversion failures.
4. `test_data_cleaning_pipeline_eliminates_null_records`
   - Verifies `clean_raw_data` drops or imputes records with null date/store/item and handles null sales.
5. `test_data_cleaning_pipeline_removes_composite_key_duplicates`
   - Verifies duplicate tuples of `(date, store, item)` are deduplicated.
6. `test_enriched_dataset_contains_all_ten_canonical_columns`
   - Verifies presence of all 10 canonical columns: `date, store_id, sku_id, category_name, product_name, sales, Unit_Cost, Selling_Price, Supplier_Lead_Time_Days, Current_Stock`.
7. `test_enriched_dataset_column_datatypes_conform_to_schema`
   - Verifies date is datetime64, sales/Unit_Cost/Selling_Price/Current_Stock are integers/numerics, lead time is numeric.

### Tier 2: Boundary & Corner Cases (8 tests)
8. `test_sales_volume_strictly_non_negative_boundary`
   - Asserts `sales >= 0` across 100% of rows.
9. `test_unit_cost_strictly_positive_boundary`
   - Asserts `Unit_Cost > 0` across 100% of rows.
10. `test_selling_price_strictly_exceeds_unit_cost_invariant`
    - Asserts strict ERP margin invariant: `Selling_Price > Unit_Cost` across 100% of rows.
11. `test_gross_margin_percentage_falls_within_retail_bounds`
    - Asserts gross margin $(P - C) / P \in (0.0, 1.0)$ across 100% of rows.
12. `test_supplier_lead_time_days_satisfies_minimum_boundary_of_one`
    - Asserts lower-bound clipping: `Supplier_Lead_Time_Days >= 1.0` across 100% of rows.
13. `test_current_stock_quantity_strictly_non_negative_boundary`
    - Asserts inventory lower bound: `Current_Stock >= 0` across 100% of rows.
14. `test_zero_null_or_missing_values_across_all_enriched_columns`
    - Asserts zero NaN/null values across the entire enriched DataFrame.
15. `test_selling_price_bounds_align_with_vietnamese_dong_currency`
    - Asserts selling prices fall within realistic Vietnamese retail scale (4,000 VND to 1,000,000 VND).

### Tier 3: Cross-Feature Combinations (6 tests)
16. `test_modulo_seven_day_of_week_alignment_preserves_weekly_seasonality`
    - Asserts time shift delta satisfies $\Delta t \equiv 0 \pmod 7$, preserving identical weekday alignment before and after shifting.
17. `test_time_shift_starts_from_canonical_target_baseline_year`
    - Asserts shifted dates start from canonical baseline $\ge 2024-01-01$.
18. `test_fifty_skus_properly_distributed_across_three_categories`
    - Asserts exactly 50 unique SKUs across exactly 3 categories (`Thực phẩm khô`, `Đồ uống`, `Hóa mỹ phẩm`), with $\ge 10$ SKUs per category.
19. `test_sku_to_product_name_mapping_is_deterministic_bijection`
    - Asserts each SKU ID maps to exactly 1 distinct, non-empty Vietnamese product name.
20. `test_store_identifiers_correctly_mapped_from_raw_stores`
    - Asserts distinct store count is preserved during store ID localization mapping.
21. `test_supplier_lead_time_distribution_characteristics_by_category`
    - Asserts category-level mean lead times satisfy realistic FMCG supply chain dynamics ($\ge 1.0$).

### Tier 4: Real-World Workload & Parquet Validity (6 tests)
22. `test_processed_parquet_artifact_readable_with_pyarrow`
    - Asserts `data/processed/daily_sales_enriched.parquet` exists and is readable via PyArrow engine.
23. `test_processed_parquet_row_count_exceeds_production_scale`
    - Asserts parquet file contains full production scale ($\ge 500,000$ rows).
24. `test_processed_parquet_zero_null_audit`
    - Asserts zero null values across the production Parquet artifact.
25. `test_processed_parquet_adheres_to_strict_margin_invariant`
    - Asserts `Selling_Price > Unit_Cost` across 100% of records in the production Parquet artifact.
26. `test_processed_parquet_lead_time_invariant`
    - Asserts `Supplier_Lead_Time_Days >= 1.0` across 100% of records in the production Parquet artifact.
27. `test_processed_parquet_current_stock_non_negative_invariant`
    - Asserts `Current_Stock >= 0` across 100% of records in the production Parquet artifact.

---

## 4. Guardrail Compliance Verification

- **Zero-Comment Policy**: PASS (0 comments `# ...`, 0 docstrings in `tests/test_data_pipeline.py`).
- **Blind Context-Neutral Naming**: PASS (0 forbidden tokens in file and test names).
- **Feature Isolation**: PASS (Test code imports public feature entrypoints and modules).
- **Vibe Guard Gate**:
  ```powershell
  node scripts/vibe-guard.mjs
  ```
  Result: `✅ RÀO CHẮN CỨNG (VIBE GUARD): PASS 100% (0 comment, đúng cô lập, khớp Feature Map)` with Exit Code 0.
