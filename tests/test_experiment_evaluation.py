import importlib.util
import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
from fastapi.testclient import TestClient

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

EVALUATION_JSON = WORKSPACE_ROOT / "data" / "processed" / "experiment_evaluation.json"


def load_replenishment_pkg():
    pkg_name = "inventory_replenishment"
    if pkg_name in sys.modules:
        return sys.modules[pkg_name]
    pkg_dir = WORKSPACE_ROOT / "src" / "features" / "inventory-replenishment"
    spec = importlib.util.spec_from_file_location(
        pkg_name,
        pkg_dir / "__init__.py",
        submodule_search_locations=[str(pkg_dir)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules[pkg_name] = module
    spec.loader.exec_module(module)
    return module


def test_counterfactual_policy_simulation_invariants():
    replenishment_mod = load_replenishment_pkg()
    dates = pd.date_range("2026-09-01", periods=60, freq="D")
    rng = np.random.default_rng(42)

    records = []
    for store_id in ("STORE-HCM-01", "STORE-HCM-02"):
        for sku_id, cat_id, sup_id in (
            ("SKU-DRY-001", "CAT-DRY", "SUP-MSN"),
            ("SKU-BEV-001", "CAT-BEV", "SUP-VNM"),
        ):
            base_sales = rng.integers(35, 65, size=len(dates))
            for idx, dt in enumerate(dates):
                records.append(
                    {
                        "date": dt,
                        "store_id": store_id,
                        "sku_id": sku_id,
                        "category_id": cat_id,
                        "supplier_id": sup_id,
                        "sales": float(base_sales[idx]),
                        "unit_cost": 15000.0,
                    }
                )

    sales_df = pd.DataFrame(records)
    abc_df = pd.DataFrame(
        [
            {"store_id": "STORE-HCM-01", "sku_id": "SKU-DRY-001", "z_score": 2.326},
            {"store_id": "STORE-HCM-01", "sku_id": "SKU-BEV-001", "z_score": 1.645},
            {"store_id": "STORE-HCM-02", "sku_id": "SKU-DRY-001", "z_score": 2.326},
            {"store_id": "STORE-HCM-02", "sku_id": "SKU-BEV-001", "z_score": 1.282},
        ]
    )
    leaderboard_df = pd.DataFrame(
        [
            {"store_id": "STORE-HCM-01", "sku_id": "SKU-DRY-001", "champion_rmse": 7.5},
            {"store_id": "STORE-HCM-01", "sku_id": "SKU-BEV-001", "champion_rmse": 6.8},
            {"store_id": "STORE-HCM-02", "sku_id": "SKU-DRY-001", "champion_rmse": 7.2},
            {"store_id": "STORE-HCM-02", "sku_id": "SKU-BEV-001", "champion_rmse": 6.5},
        ]
    )

    result = replenishment_mod.evaluate_counterfactual_policies(
        sales_df=sales_df,
        abc_df=abc_df,
        leaderboard_df=leaderboard_df,
        cutoff_date="2026-10-30",
        simulation_days=30,
    )

    naive = result["naiveRuleOfThumb"]
    ai = result["stochasticAiRop"]
    assert result["evaluationWindow"]["seriesEvaluated"] == 4
    assert 0.0 <= naive["unitFillRatePct"] <= 100.0
    assert 0.0 <= ai["unitFillRatePct"] <= 100.0
    assert ai["unitFillRatePct"] >= naive["unitFillRatePct"]
    assert ai["stockoutEventRatePct"] <= naive["stockoutEventRatePct"]
    assert ai["moqAndCasePackCompliancePct"] == 100.0


def test_fva_benchmark_scenario_separates_value_add_and_bias():
    replenishment_mod = load_replenishment_pkg()
    dates = pd.date_range("2026-09-28", periods=14, freq="D")
    val_df = pd.DataFrame(
        {
            "date": dates,
            "actual_demand": [50.0, 52.0, 48.0, 51.0, 49.0, 50.0, 82.0] * 2,
            "lgbm_p50": [50.0, 52.0, 48.0, 51.0, 49.0, 50.0, 55.0] * 2,
        }
    )

    fva = replenishment_mod.evaluate_fva_benchmark_scenario(val_df)
    assert fva["validationRows"] == 14
    assert fva["informedHitlOverride"]["status"] == "POSITIVE_VALUE_ADDED"
    assert fva["informedHitlOverride"]["fvaAbsPct"] > 0.0
    assert fva["uncalibratedBiasOverride"]["status"] == "DESTRUCTIVE_OVERRIDE"
    assert fva["uncalibratedBiasOverride"]["fvaAbsPct"] < 0.0


def test_production_experiment_evaluation_artifact_and_api():
    assert EVALUATION_JSON.exists(), "experiment_evaluation.json must be generated"
    payload = json.loads(EVALUATION_JSON.read_text(encoding="utf-8"))

    policy_eval = payload["inventoryPolicyEvaluation"]
    assert policy_eval["evaluationWindow"]["seriesEvaluated"] == 500
    assert policy_eval["evaluationWindow"]["totalSkuDays"] == 15000
    assert policy_eval["stochasticAiRop"]["stockoutEventRatePct"] < policy_eval["naiveRuleOfThumb"]["stockoutEventRatePct"]
    assert policy_eval["stochasticAiRop"]["unitFillRatePct"] > 99.0
    assert policy_eval["stochasticAiRop"]["moqAndCasePackCompliancePct"] == 100.0

    from src.app.api.main import app

    client = TestClient(app)
    resp = client.get("/api/v1/analytics/experiment-evaluation")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    assert body["data"]["fvaEvaluation"]["aiBaselineWmapePct"] == 10.25

    overview_resp = client.get("/api/v1/overview/kpis")
    assert overview_resp.status_code == 200
    overview_body = overview_resp.json()
    assert isinstance(overview_body["data"]["benchmarkSummary"], dict)
    assert "tier3LightGbmGlobal" in overview_body["data"]["benchmarkSummary"]["tierMetrics"]
