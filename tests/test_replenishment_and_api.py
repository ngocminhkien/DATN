import importlib.util
import json
import sys
import time
from pathlib import Path
import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent
if str(WORKSPACE_ROOT) not in sys.path:
    sys.path.insert(0, str(WORKSPACE_ROOT))

REPLENISHMENT_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "replenishment_plan_rop.parquet"
REPLENISHMENT_JSON = WORKSPACE_ROOT / "data" / "processed" / "replenishment_summary.json"
PR_PARQUET = WORKSPACE_ROOT / "data" / "processed" / "purchase_requisitions.parquet"


def load_feature_pkg(pkg_name: str, folder_name: str):
    if pkg_name in sys.modules:
        return sys.modules[pkg_name]
    pkg_dir = WORKSPACE_ROOT / "src" / "features" / folder_name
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
def replenishment_pkg():
    return load_feature_pkg("inventory_replenishment", "inventory-replenishment")


@pytest.fixture(scope="session")
def forecasting_pkg():
    return load_feature_pkg("demand_forecasting", "demand-forecasting")


@pytest.fixture(scope="session")
def requisition_pkg():
    return load_feature_pkg("purchase_requisition", "purchase-requisition")


@pytest.fixture()
def api_client(tmp_path):
    from src.app.api.main import create_app

    isolated_db = tmp_path / "supply_chain_isolated.db"
    app_instance = create_app(
        db_path=str(isolated_db),
        processed_dir=str(WORKSPACE_ROOT / "data" / "processed"),
    )
    return TestClient(app_instance)


def test_stochastic_safety_stock_and_rop_formula(replenishment_pkg):
    forecast_series = [42.0, 48.0, 55.0, 65.0, 60.0, 40.0, 45.0] * 2
    res = replenishment_pkg.evaluate_single_policy(
        forecast_series=forecast_series,
        rmse_error=6.5,
        z_score=2.326,
        lead_time_mean=2.0,
        lead_time_std=0.4,
        review_period_days=3,
        on_hand_qty=85,
        on_order_qty=24,
        reserved_qty=5,
        min_order_qty=24,
        case_pack_size=12,
        shelf_life_days=180,
    )
    assert res["lead_time_demand_forecast"] == 90
    assert np.isclose(res["sigma_ddlt"], 20.21, atol=0.1)
    assert res["safety_stock"] == 48
    assert res["reorder_point"] == 138
    assert res["order_up_to_level"] == 318
    assert res["inventory_position"] == 104
    assert res["recommended_order_qty"] == 216
    assert res["recommended_cases"] == 18
    assert res["stock_alert_status"] == "CRITICAL"

    warning_case = replenishment_pkg.evaluate_single_policy(
        forecast_series=forecast_series,
        rmse_error=6.5,
        z_score=2.326,
        lead_time_mean=2.0,
        lead_time_std=0.4,
        review_period_days=3,
        on_hand_qty=95,
        on_order_qty=14,
        reserved_qty=5,
        min_order_qty=24,
        case_pack_size=12,
        shelf_life_days=180,
    )
    assert warning_case["inventory_position"] == 104
    assert warning_case["stock_alert_status"] == "WARNING"


def test_roq_zero_when_inventory_position_above_rop(replenishment_pkg):
    forecast_series = [20.0] * 14
    res = replenishment_pkg.evaluate_single_policy(
        forecast_series=forecast_series,
        rmse_error=3.0,
        z_score=1.645,
        lead_time_mean=2.0,
        lead_time_std=0.3,
        review_period_days=3,
        on_hand_qty=200,
        on_order_qty=0,
        reserved_qty=0,
        min_order_qty=12,
        case_pack_size=6,
        shelf_life_days=365,
    )
    assert res["inventory_position"] > res["reorder_point"]
    assert res["recommended_order_qty"] == 0
    assert res["recommended_cases"] == 0


def test_cold_start_three_stage_bayesian_shrinkage(replenishment_pkg):
    peers = [[10.0] * 14, [14.0] * 14, [12.0] * 14]
    peer_cvs = [0.20, 0.30, 0.25]

    series_s1, sigma_s1, is_cs_1 = replenishment_pkg.compute_cold_start_parameters(5, peers, peer_cvs, 1.0)
    assert len(series_s1) == 14
    assert np.isclose(series_s1[0], 12.0)
    assert np.isclose(sigma_s1, 12.0 * 0.25 * 1.25)
    assert is_cs_1 is True

    _, sigma_s2, is_cs_2 = replenishment_pkg.compute_cold_start_parameters(15, peers, peer_cvs, 1.75)
    assert np.isclose(sigma_s2, 0.5 * sigma_s1 + 0.5 * 1.75)
    assert is_cs_2 is True

    _, sigma_s3, is_cs_3 = replenishment_pkg.compute_cold_start_parameters(30, peers, peer_cvs, 1.75)
    assert np.isclose(sigma_s3, 1.75)
    assert is_cs_3 is False


def test_fva_metrics_and_override_guardrails(forecasting_pkg):
    with pytest.raises(ValueError):
        forecasting_pkg.validate_override_payload("INVALID_REASON", 50.0, 40.0)

    check_high = forecasting_pkg.validate_override_payload("LOCAL_MARKETING_EVENT", 75.0, 48.0)
    assert check_high["guardrail_warning"] == "HIGH_DEVIATION_OVER_50_PCT"

    fva_positive = forecasting_pkg.compute_fva_metrics(
        y_true=[100.0, 100.0],
        ai_forecast=[80.0, 80.0],
        consensus_forecast=[95.0, 95.0],
    )
    assert fva_positive["fvaAbsPct"] > 0
    assert fva_positive["valueStatus"] == "POSITIVE_VALUE_ADDED"

    fva_negative = forecasting_pkg.compute_fva_metrics(
        y_true=[100.0, 100.0],
        ai_forecast=[95.0, 95.0],
        consensus_forecast=[70.0, 70.0],
    )
    assert fva_negative["fvaAbsPct"] < 0
    assert fva_negative["valueStatus"] == "DESTRUCTIVE_OVERRIDE"


def test_production_replenishment_and_requisition_parquets():
    if not REPLENISHMENT_PARQUET.exists() or not REPLENISHMENT_JSON.exists():
        pytest.skip("replenishment_plan_rop.parquet not generated yet")

    plan_df = pd.read_parquet(REPLENISHMENT_PARQUET)
    assert len(plan_df) == 500
    assert plan_df.isna().sum().sum() == 0
    assert (plan_df["safety_stock"] >= 0).all()
    assert (plan_df["reorder_point"] >= plan_df["safety_stock"]).all()

    orders = plan_df[plan_df["recommended_order_qty"] > 0]
    if not orders.empty:
        assert (orders["recommended_order_qty"] >= orders["min_order_qty"]).all()
        assert ((orders["recommended_order_qty"] % orders["case_pack_size"]) == 0).all()

    summary = json.loads(REPLENISHMENT_JSON.read_text(encoding="utf-8"))
    assert summary["totalSkusEvaluated"] == 500

    if PR_PARQUET.exists():
        pr_df = pd.read_parquet(PR_PARQUET)
        assert (pr_df["total_order_value_vnd"] > 0).all()


def test_api_endpoints_and_reactive_hitl_override(api_client):
    health = api_client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.json()["data"]["status"] == "HEALTHY"

    kpis = api_client.get("/api/v1/overview/kpis")
    assert kpis.status_code == 200
    assert kpis.json()["data"]["inventorySummary"]["totalSkusEvaluated"] == 500

    catalog = api_client.get("/api/v1/catalog/abc-xyz?locationId=STORE-HCM-01&abcClass=A")
    assert catalog.status_code == 200
    assert len(catalog.json()["data"]["items"]) > 0

    suggestions = api_client.get("/api/v1/inventory/replenishment-suggestions?page=1&limit=10")
    assert suggestions.status_code == 200
    assert len(suggestions.json()["data"]["items"]) == 10
    assert suggestions.json()["pagination"]["total"] == 500

    series_resp = api_client.get("/api/v1/forecasts/series?locationId=STORE-HCM-01&skuId=SKU-BEV-001")
    assert series_resp.status_code == 200
    first_detail = series_resp.json()["data"]["forecastHorizon"][0]
    detail_id = first_detail["detail_id"]
    baseline_val = float(first_detail["ai_forecast_p50"])

    override_resp = api_client.patch(
        f"/api/v1/forecasts/details/{detail_id}/override",
        json={
            "overriddenForecast": round(baseline_val * 2.5, 2),
            "reasonCode": "LOCAL_MARKETING_EVENT",
            "plannerNote": "Store campaign boost",
            "plannerUsername": "planner_minhkien",
        },
    )
    assert override_resp.status_code == 200
    ov_data = override_resp.json()["data"]
    assert ov_data["guardrailWarning"] == "HIGH_DEVIATION_OVER_50_PCT"
    assert ov_data["recalculatedReplenishment"]["newRop"] >= ov_data["recalculatedReplenishment"]["previousRop"]


def test_api_async_forecast_run_and_requisition_approval(api_client):
    run_resp = api_client.post(
        "/api/v1/forecasts/runs",
        json={"horizonDays": 14, "cutoffDate": "2026-10-31", "triggeredBy": "pytest_runner"},
    )
    assert run_resp.status_code == 202
    run_id = run_resp.json()["data"]["runId"]

    final_status = None
    for _ in range(20):
        poll = api_client.get(f"/api/v1/forecasts/runs/{run_id}/status")
        assert poll.status_code == 200
        final_status = poll.json()["data"]["status"]
        if final_status in ("COMPLETED", "FAILED"):
            break
        time.sleep(0.05)
    assert final_status == "COMPLETED"

    gen_resp = api_client.post("/api/v1/requisitions/generate")
    assert gen_resp.status_code == 200
    prs = gen_resp.json()["data"]["items"]
    if prs:
        req_id = prs[0]["requisition_id"]
        detail = api_client.get(f"/api/v1/requisitions/{req_id}")
        assert detail.status_code == 200
        assert len(detail.json()["data"]["items"]) > 0

        approve = api_client.patch(
            f"/api/v1/requisitions/{req_id}/decision",
            json={"action": "APPROVED", "approvedBy": "manager_kien", "approvalNote": "Approved"},
        )
        assert approve.status_code == 200
        assert approve.json()["data"]["status"] == "APPROVED"

        re_approve = api_client.patch(
            f"/api/v1/requisitions/{req_id}/decision",
            json={"action": "REJECTED", "approvedBy": "manager_kien", "approvalNote": "Late"},
        )
        assert re_approve.status_code == 400
