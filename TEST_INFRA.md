# Test Infrastructure Specification (TEST_INFRA.md)
## Sprint 1 Automated Test Infrastructure

- **Author**: `test_writer_1`
- **Date**: 2026-11-02
- **Test Target**: `tests/test_data_pipeline.py`
- **Framework**: `pytest>=8.0.0`
- **Python Version**: `3.12.10`

---

## 1. Test Harness Architecture

The test harness uses a 4-tier opaque-box testing methodology designed to validate end-to-end correctness of the shopping demand forecast data preparation pipeline without depending on internal implementation private variables.

```text
tests/
├── .gitkeep
└── test_data_pipeline.py    # 27 tests covering Tiers 1 to 4
```

### 1.1 Fixture Hierarchy
- `cleaner_module`: Dynamically discovers and loads `src/features/data-preparation/download_and_clean.py`.
- `enricher_module`: Dynamically discovers and loads `src/features/data-preparation/enrich_and_localize.py`.
- `raw_sales_dataframe`: Loads `data/raw/train.csv` or invokes the fallback synthetic generator to create realistic 913,000-row baseline data.
- `cleaned_sales_dataframe`: Extracts a 7,000-record continuous window ($14 \text{ days} \times 10 \text{ stores} \times 50 \text{ items}$, preserving $\Delta t \equiv 0 \pmod 7$) and runs `clean_raw_data`.
- `enriched_sales_dataframe`: Runs `enrich_dataset` on the cleaned sample window to test SKU mapping, ERP synthesis, and time shifting.
- `processed_parquet_dataframe`: Loads production artifact `data/processed/daily_sales_enriched.parquet` to verify on-disk serialization and compression.

---

## 2. Invariant Specifications

The test harness enforces mathematical and business invariants:

1. **Strict Margin Invariant**:
   $$\forall i, t: \text{Selling\_Price}_{i,t} > \text{Unit\_Cost}_{i,t} > 0$$
   $$\text{GrossMargin} = \frac{\text{Selling\_Price} - \text{Unit\_Cost}}{\text{Selling\_Price}} \in (0.0, 1.0)$$

2. **Supply Chain Lead Time Lower Bound**:
   $$\forall i, t: \text{Supplier\_Lead\_Time\_Days}_{i,t} \ge 1.0$$

3. **Non-Negative Sales & Stock Volumes**:
   $$\forall i, s, t: \text{sales}_{i,s,t} \ge 0, \quad \text{Current\_Stock}_{i,s,t} \ge 0$$

4. **Modulo-7 Weekday Alignment Preservation**:
   $$\forall t: (t_{\text{shifted}} - t_{\text{source}}) \pmod 7 = 0 \iff \text{DayOfWeek}(t_{\text{shifted}}) = \text{DayOfWeek}(t_{\text{source}})$$

5. **Completeness & Zero-Null Invariant**:
   $$\sum_{c \in \text{Columns}} \text{null\_count}(c) = 0$$

---

## 3. Execution Instructions

```powershell
& "C:\Users\Ngoc Minh Kien\AppData\Local\Programs\Python\Python312\python.exe" -m pytest tests/test_data_pipeline.py -v
```
