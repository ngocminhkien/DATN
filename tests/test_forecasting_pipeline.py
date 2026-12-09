import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import pytest

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
CLASSIFICATION_DIR = WORKSPACE_ROOT / "src" / "features" / "catalog-classification"
FORECASTING_DIR = WORKSPACE_ROOT / "src" / "features" / "demand-forecasting"
SALES_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "daily_sales_enriched.parquet"
ABC_XYZ_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "abc_xyz_classification.parquet"
VAL_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "walk_forward_validation_results.parquet"
LEADERBOARD_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "sku_model_leaderboard.parquet"
FORECAST_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "forecast_results_detail.parquet"
BENCHMARK_JSON = WORKSPACE_ROOT / "data" / "processed" / "benchmark_summary.json"


def load_package(pkg_name: str, pkg_dir: Path):
    spec = importlib.util.spec_from_file_location(
        pkg_name,
        pkg_dir / "__init__.py",
        submodule_search_locations=[str(pkg_dir)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[pkg_name] = module
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="session")
def catalog_pkg():
    return load_package("catalog_classification", CLASSIFICATION_DIR)


@pytest.fixture(scope="session")
def forecast_pkg():
    return load_package("demand_forecasting", FORECASTING_DIR)


@pytest.fixture(scope="session")
def sample_sales_df():
    if not SALES_PARQUET.exists():
        pytest.skip("daily_sales_enriched.parquet is not available")
    df = pd.read_parquet(SALES_PARQUET)
    return df[df["store_id"].isin(["STORE-HCM-01", "STORE-HCM-02"])].copy()


def test_abc_xyz_classification_invariants(catalog_pkg, sample_sales_df):
    result = catalog_pkg.classify_abc_xyz_matrix(sample_sales_df, cutoff_date="2026-10-31", window_days=365)
    assert len(result) == 100
    assert (result["cv_value"] >= 0.0).all()
    assert result["abc_class"].isin(["A", "B", "C"]).all()
    assert result["xyz_class"].isin(["X", "Y", "Z"]).all()
    assert result["target_service_level"].between(0.90, 0.99).all()

    store_shares = result.groupby("store_id")["revenue_share_pct"].sum()
    assert np.allclose(store_shares.to_numpy(), 100.0, atol=0.05)


def test_abc_xyz_temporal_cutoff_prevents_future_leakage(catalog_pkg, sample_sales_df):
    baseline = catalog_pkg.classify_abc_xyz_matrix(sample_sales_df, cutoff_date="2026-10-31", window_days=365)
    mutated = sample_sales_df.copy()
    mutated["date"] = pd.to_datetime(mutated["date"])
    future_mask = mutated["date"] > pd.to_datetime("2026-10-31")
    mutated.loc[future_mask, "sales"] = 999999
    mutated.loc[future_mask, "revenue_vnd"] = 999999999

    after_mutation = catalog_pkg.classify_abc_xyz_matrix(mutated, cutoff_date="2026-10-31", window_days=365)
    pd.testing.assert_frame_equal(baseline, after_mutation)


def test_zero_data_leakage_future_mutation_invariance(forecast_pkg, sample_sales_df):
    cutoff = "2026-10-17"
    base_slice = sample_sales_df[sample_sales_df["sku_id"].isin(["SKU-DRY-001", "SKU-BEV-001"])].copy()
    base_slice["date"] = pd.to_datetime(base_slice["date"])
    base_slice = base_slice[base_slice["date"] <= pd.to_datetime("2026-10-31")]

    mutated_slice = base_slice.copy()
    mutated_slice.loc[mutated_slice["date"] > pd.to_datetime(cutoff), "sales"] = 999999

    feat_base = forecast_pkg.build_leak_free_features(base_slice, horizon_days=14)
    feat_mutated = forecast_pkg.build_leak_free_features(mutated_slice, horizon_days=14)

    target_mask = feat_base["date"] > pd.to_datetime(cutoff)
    numeric_cols = forecast_pkg.NUMERIC_FEATURES
    pd.testing.assert_frame_equal(
        feat_base.loc[target_mask, numeric_cols].reset_index(drop=True),
        feat_mutated.loc[target_mask, numeric_cols].reset_index(drop=True),
    )


def test_cyclical_calendar_unit_circle_identity(forecast_pkg):
    dates = pd.Series(pd.date_range("2026-01-01", "2026-01-31", freq="D"))
    cal = forecast_pkg.build_calendar_feature_lookup(dates)
    assert np.allclose(cal["dow_sin"] ** 2 + cal["dow_cos"] ** 2, 1.0, atol=1e-6)
    assert np.allclose(cal["dom_sin"] ** 2 + cal["dom_cos"] ** 2, 1.0, atol=1e-6)
    assert np.allclose(cal["woy_sin"] ** 2 + cal["woy_cos"] ** 2, 1.0, atol=1e-6)


def test_evaluation_metrics_exact_formulas(forecast_pkg):
    y_true = np.array([10.0, 20.0, 30.0])
    y_pred = np.array([12.0, 18.0, 36.0])
    assert np.isclose(forecast_pkg.compute_wmape(y_true, y_pred), (10.0 / 60.0) * 100.0)
    assert np.isclose(forecast_pkg.compute_mae(y_true, y_pred), 10.0 / 3.0)
    assert np.isclose(forecast_pkg.compute_rmse(y_true, y_pred), np.sqrt((4.0 + 4.0 + 36.0) / 3.0))
    assert np.isclose(forecast_pkg.compute_forecast_bias(y_true, y_pred), (6.0 / 60.0) * 100.0)
    assert forecast_pkg.compute_wmape(np.zeros(3), np.zeros(3)) == 0.0


def test_sliding_window_folds_non_overlapping_and_causal(forecast_pkg):
    folds = forecast_pkg.build_sliding_window_folds("2026-10-31", num_folds=4, horizon_days=14, train_window_days=730)
    assert len(folds) == 4
    prev_val_end = None
    for fold in folds:
        fold_cutoff = pd.to_datetime(fold["fold_cutoff"])
        val_start = pd.to_datetime(fold["val_start"])
        val_end = pd.to_datetime(fold["val_end"])
        assert val_start > fold_cutoff
        assert (val_end - val_start).days + 1 == 14
        if prev_val_end is not None:
            assert val_start == prev_val_end + pd.Timedelta(days=1)
        prev_val_end = val_end


def test_production_abc_xyz_parquet_artifact():
    if not ABC_XYZ_PARQUET.exists():
        pytest.skip("abc_xyz_classification.parquet not generated yet")
    df = pd.read_parquet(ABC_XYZ_PARQUET)
    assert len(df) == 500
    assert df.isna().sum().sum() == 0
    assert df["abc_class"].isin(["A", "B", "C"]).all()
    assert df["xyz_class"].isin(["X", "Y", "Z"]).all()


def test_production_validation_and_quantile_monotonicity():
    if not VAL_PARQUET.exists():
        pytest.skip("walk_forward_validation_results.parquet not generated yet")
    df = pd.read_parquet(VAL_PARQUET)
    assert len(df) == 28000
    assert df.isna().sum().sum() == 0
    assert (df["tier1_ma_forecast"] >= 0).all()
    assert (df["tier2_hw_forecast"] >= 0).all()
    assert (df["lgbm_p10"] >= 0).all()
    assert (df["lgbm_p10"] <= df["lgbm_p50"]).all()
    assert (df["lgbm_p50"] <= df["lgbm_p90"]).all()


def test_production_leaderboard_champion_selection():
    if not LEADERBOARD_PARQUET.exists():
        pytest.skip("sku_model_leaderboard.parquet not generated yet")
    df = pd.read_parquet(LEADERBOARD_PARQUET)
    assert len(df) == 500
    assert df.isna().sum().sum() == 0
    min_wmape = df[["tier1_wmape", "tier2_wmape", "tier3_wmape"]].min(axis=1)
    assert np.allclose(df["champion_wmape"], min_wmape, atol=1e-4)


def test_production_future_forecast_and_benchmark_summary():
    if not FORECAST_PARQUET.exists() or not BENCHMARK_JSON.exists():
        pytest.skip("forecast_results_detail.parquet or benchmark_summary.json not generated yet")
    df = pd.read_parquet(FORECAST_PARQUET)
    assert len(df) == 7000
    assert df.isna().sum().sum() == 0
    assert (df["ai_bound_p10"] <= df["ai_forecast_p50"]).all()
    assert (df["ai_forecast_p50"] <= df["ai_bound_p90"]).all()
    assert np.allclose(df["consensus_forecast"], df["ai_forecast_p50"])

    summary = json.loads(BENCHMARK_JSON.read_text(encoding="utf-8"))
    assert summary["totalSeriesEvaluated"] == 500
    assert summary["totalValidationRows"] == 28000
    for key in ("tier1SeasonalMovingAverage", "tier2HoltWinters", "tier3LightGbmGlobal"):
        assert key in summary["tierMetrics"]
        assert summary["tierMetrics"][key]["wmapePct"] > 0
