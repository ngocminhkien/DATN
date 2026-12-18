import importlib.util
import sys
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional
import pandas as pd
from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from src.shared.storage import SupplyChainStore


def load_feature_package(pkg_name: str, folder_name: str):
    if pkg_name in sys.modules:
        return sys.modules[pkg_name]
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


forecast_pkg = load_feature_package("demand_forecasting", "demand-forecasting")
replenishment_pkg = load_feature_package("inventory_replenishment", "inventory-replenishment")
requisition_pkg = load_feature_package("purchase_requisition", "purchase-requisition")
operations_pkg = load_feature_package("pipeline_operations", "pipeline-operations")


class ForecastRunRequest(BaseModel):
    horizonDays: int = Field(default=14, ge=1, le=60)
    cutoffDate: str = Field(default="2026-10-31")
    enableDemandUncensoring: bool = Field(default=True)
    walkForwardFolds: int = Field(default=4, ge=1, le=8)
    triggeredBy: str = Field(default="planner_minhkien")


class ForecastOverrideRequest(BaseModel):
    overriddenForecast: float = Field(..., ge=0.0)
    reasonCode: str = Field(...)
    plannerNote: str = Field(default="")
    plannerUsername: str = Field(default="planner_minhkien")


class ForecastResetRequest(BaseModel):
    plannerUsername: str = Field(default="planner_minhkien")


class RequisitionDecisionRequest(BaseModel):
    action: str = Field(...)
    approvedBy: str = Field(default="manager_supply_chain")
    approvalNote: str = Field(default="")


class RequisitionItemQtyRequest(BaseModel):
    plannerFinalQty: int = Field(..., ge=0)


def create_app(
    db_path: str = "data/processed/supply_chain.db",
    processed_dir: str = "data/processed",
) -> FastAPI:
    application = FastAPI(
        title="Sales-Driven Demand Forecasting & Inventory Replenishment API",
        version="1.0.0",
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    store = SupplyChainStore(db_path=db_path)
    store.seed_from_processed_parquets(processed_dir=processed_dir, force_reseed=False)
    application.state.store = store

    processed_root = Path(processed_dir)
    sales_cache: Optional[pd.DataFrame] = None
    leaderboard_cache: Optional[pd.DataFrame] = None

    def get_sales_history_df() -> pd.DataFrame:
        nonlocal sales_cache
        if sales_cache is None:
            sales_path = processed_root / "daily_sales_enriched.parquet"
            if sales_path.exists():
                raw = pd.read_parquet(sales_path, columns=["date", "store_id", "sku_id", "sales", "revenue_vnd"])
                raw["date"] = pd.to_datetime(raw["date"])
                cutoff = pd.to_datetime("2026-10-31")
                recent_start = cutoff - pd.Timedelta(days=44)
                sales_cache = raw[(raw["date"] >= recent_start) & (raw["date"] <= cutoff)].copy()
            else:
                sales_cache = pd.DataFrame(columns=["date", "store_id", "sku_id", "sales", "revenue_vnd"])
        return sales_cache

    def get_leaderboard_df() -> pd.DataFrame:
        nonlocal leaderboard_cache
        if leaderboard_cache is None:
            lb_path = processed_root / "sku_model_leaderboard.parquet"
            if lb_path.exists():
                leaderboard_cache = pd.read_parquet(lb_path)
            else:
                leaderboard_cache = pd.DataFrame()
        return leaderboard_cache

    @application.get("/api/v1/health")
    def health_check() -> Dict[str, Any]:
        active = store.get_active_run()
        return {
            "success": True,
            "data": {
                "status": "HEALTHY",
                "activeRunId": active["run_id"] if active else None,
            },
        }

    @application.get("/api/v1/overview/kpis")
    def get_overview_kpis() -> Dict[str, Any]:
        policies = store.list_inventory_policies(page=1, limit=1)
        summary = policies["summary"]
        active = store.get_active_run()
        benchmark = active.get("benchmark_summary") if active else {}
        while isinstance(benchmark, str):
            import json
            benchmark = json.loads(benchmark)
        requisitions = store.list_requisitions()
        pending_prs = sum(1 for r in requisitions if r["status"] == "PENDING_APPROVAL")
        abc_rows = store.list_abc_xyz()
        top_selling = abc_rows[:8]
        total_annual_revenue = sum(int(r["total_revenue_vnd"]) for r in abc_rows)
        return {
            "success": True,
            "data": {
                "inventorySummary": {
                    "totalSkusEvaluated": int(summary.get("total_skus") or 0),
                    "criticalStockoutRiskCount": int(summary.get("critical_count") or 0),
                    "warningReorderNowCount": int(summary.get("warning_count") or 0),
                    "healthyStockCount": int(summary.get("healthy_count") or 0),
                    "overstockCount": int(summary.get("overstock_count") or 0),
                    "totalRecommendedPurchaseValueVnd": int(summary.get("total_order_value") or 0),
                    "totalAnnualRevenueVnd": int(total_annual_revenue),
                },
                "pendingRequisitionsCount": pending_prs,
                "benchmarkSummary": benchmark,
                "topSellingSkus": top_selling,
            },
        }

    @application.get("/api/v1/analytics/experiment-evaluation")
    def get_experiment_evaluation() -> Dict[str, Any]:
        import json

        eval_path = processed_root / "experiment_evaluation.json"
        if eval_path.exists():
            report = json.loads(eval_path.read_text(encoding="utf-8"))
        else:
            report, _ = replenishment_pkg.run_experiment_evaluation(processed_dir=str(processed_root))
        return {
            "success": True,
            "data": report,
        }

    @application.get("/api/v1/catalog/abc-xyz")
    def get_abc_xyz_catalog(
        locationId: Optional[str] = None,
        abcClass: Optional[str] = None,
        xyzClass: Optional[str] = None,
        categoryId: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Dict[str, Any]:
        rows = store.list_abc_xyz(
            location_id=locationId,
            abc_class=abcClass,
            xyz_class=xyzClass,
            category_id=categoryId,
            search=search,
        )
        matrix_counts: Dict[str, int] = {}
        for row in rows:
            mc = row["matrix_class"]
            matrix_counts[mc] = matrix_counts.get(mc, 0) + 1
        return {
            "success": True,
            "data": {
                "matrixCounts": matrix_counts,
                "items": rows,
            },
        }

    @application.get("/api/v1/forecasts/series")
    def get_forecast_series(
        locationId: str = Query(...),
        skuId: str = Query(...),
    ) -> Dict[str, Any]:
        series = store.get_forecast_series_for_sku(location_id=locationId, sku_id=skuId)
        policy = store.get_inventory_policy_by_key(location_id=locationId, sku_id=skuId)
        if not series:
            raise HTTPException(status_code=404, detail="Forecast series not found for location and SKU.")

        sales_df = get_sales_history_df()
        hist_slice = sales_df[(sales_df["store_id"] == locationId) & (sales_df["sku_id"] == skuId)].sort_values("date")
        historical_points = [
            {
                "date": row["date"].strftime("%Y-%m-%d"),
                "actualSales": int(row["sales"]),
            }
            for _, row in hist_slice.iterrows()
        ]

        lb_df = get_leaderboard_df()
        sku_benchmark = None
        if not lb_df.empty:
            lb_match = lb_df[(lb_df["store_id"] == locationId) & (lb_df["sku_id"] == skuId)]
            if not lb_match.empty:
                sku_benchmark = lb_match.iloc[0].to_dict()

        override_logs = store.list_forecast_overrides(location_id=locationId, sku_id=skuId, limit=25)
        return {
            "success": True,
            "data": {
                "locationId": locationId,
                "skuId": skuId,
                "overrideReasonCodes": list(forecast_pkg.OVERRIDE_REASON_CODES),
                "policySnapshot": policy,
                "skuBenchmark": sku_benchmark,
                "historicalSeries": historical_points,
                "forecastHorizon": series,
                "overrideLogs": override_logs,
            },
        }

    @application.post("/api/v1/forecasts/runs", status_code=status.HTTP_202_ACCEPTED)
    def trigger_forecast_run(payload: ForecastRunRequest):
        try:
            created = operations_pkg.submit_async_forecast_job(
                store=store,
                horizon_days=payload.horizonDays,
                cutoff_date=payload.cutoffDate,
                runtime_parameters=payload.model_dump(),
                triggered_by=payload.triggeredBy,
            )
            return {
                "success": True,
                "data": {
                    "runId": created["run_id"],
                    "status": created["status"],
                    "progressPct": created["progress_pct"],
                    "currentStep": created["current_step"],
                    "horizonDays": created["horizon_days"],
                    "cutoffDate": created["cutoff_date"],
                    "startedAt": created["started_at"],
                    "statusPollingUrl": f"/api/v1/forecasts/runs/{created['run_id']}/status",
                },
            }
        except RuntimeError as exc:
            return JSONResponse(
                status_code=status.HTTP_409_CONFLICT,
                content={
                    "success": False,
                    "error": {
                        "code": "JOB_ALREADY_RUNNING",
                        "message": "A forecasting job is already in progress.",
                        "activeRunId": str(exc),
                    },
                },
            )

    @application.get("/api/v1/forecasts/runs")
    def list_forecast_runs(limit: int = Query(default=20, ge=1, le=100)) -> Dict[str, Any]:
        return {
            "success": True,
            "data": store.list_forecast_runs(limit=limit),
        }

    @application.get("/api/v1/forecasts/runs/{run_id}/status")
    def get_forecast_run_status(run_id: str) -> Dict[str, Any]:
        run_record = store.get_forecast_run(run_id)
        if not run_record:
            raise HTTPException(status_code=404, detail="Forecast run not found.")
        return {
            "success": True,
            "data": run_record,
        }

    def _apply_consensus_and_recompute(
        detail: Dict[str, Any],
        target_forecast: float,
        reason_code: str,
        planner_note: str,
        planner_username: str,
        is_overridden: int,
        pct_change: float,
        guardrail_warning: Optional[str],
    ) -> Dict[str, Any]:
        detail_id = int(detail["detail_id"])
        location_id = str(detail["location_id"])
        sku_id = str(detail["sku_id"])
        policy = store.get_inventory_policy_by_key(location_id, sku_id)
        if not policy:
            raise HTTPException(status_code=404, detail="Inventory policy not found for SKU.")

        series = store.get_forecast_series_for_sku(location_id, sku_id)
        updated_forecast_series = [
            float(target_forecast) if int(row["detail_id"]) == detail_id else float(row["consensus_forecast"])
            for row in series
        ]

        recomputed = replenishment_pkg.evaluate_single_policy(
            forecast_series=updated_forecast_series,
            rmse_error=float(policy["forecast_rmse_error"]),
            z_score=float(policy["z_score"]),
            lead_time_mean=float(policy["lead_time_mean_days"]),
            lead_time_std=float(policy["lead_time_std_days"]),
            review_period_days=int(policy["review_period_days"]),
            on_hand_qty=int(policy["on_hand_qty"]),
            on_order_qty=int(policy["on_order_qty"]),
            reserved_qty=int(policy["reserved_qty"]),
            min_order_qty=int(policy["min_order_qty"]),
            case_pack_size=int(policy["case_pack_size"]),
            shelf_life_days=int(policy["shelf_life_days"]),
        )
        recomputed["estimated_order_value_vnd"] = int(recomputed["recommended_order_qty"]) * int(policy["unit_cost_vnd"])

        store.save_override_and_update_policy(
            override_id=str(uuid.uuid4()),
            detail_id=detail_id,
            location_id=location_id,
            sku_id=sku_id,
            target_date=str(detail["target_date"]),
            previous_forecast=float(detail["consensus_forecast"]),
            overridden_forecast=float(target_forecast),
            reason_code=reason_code,
            planner_note=planner_note,
            planner_username=planner_username,
            updated_policy=recomputed,
            is_overridden=is_overridden,
        )

        return {
            "detailId": detail_id,
            "locationId": location_id,
            "skuId": sku_id,
            "targetDate": detail["target_date"],
            "aiBaselineP50": float(detail["ai_forecast_p50"]),
            "previousConsensus": float(detail["consensus_forecast"]),
            "newConsensusForecast": float(target_forecast),
            "overridePctChange": pct_change,
            "guardrailWarning": guardrail_warning,
            "recalculatedReplenishment": {
                "previousRop": int(policy["reorder_point"]),
                "newRop": int(recomputed["reorder_point"]),
                "previousSafetyStock": int(policy["safety_stock"]),
                "newSafetyStock": int(recomputed["safety_stock"]),
                "previousRecommendedOrderQty": int(policy["recommended_order_qty"]),
                "newRecommendedOrderQty": int(recomputed["recommended_order_qty"]),
                "newRecommendedCases": int(recomputed["recommended_cases"]),
                "stockAlertStatus": recomputed["stock_alert_status"],
            },
        }

    @application.patch("/api/v1/forecasts/details/{detail_id}/override")
    def override_forecast_detail(detail_id: int, payload: ForecastOverrideRequest) -> Dict[str, Any]:
        detail = store.get_forecast_detail_by_id(detail_id)
        if not detail:
            raise HTTPException(status_code=404, detail="Forecast detail record not found.")

        try:
            validation = forecast_pkg.validate_override_payload(
                reason_code=payload.reasonCode,
                new_forecast_value=payload.overriddenForecast,
                ai_baseline_value=float(detail["ai_forecast_p50"]),
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

        result = _apply_consensus_and_recompute(
            detail=detail,
            target_forecast=float(payload.overriddenForecast),
            reason_code=payload.reasonCode,
            planner_note=payload.plannerNote,
            planner_username=payload.plannerUsername,
            is_overridden=1,
            pct_change=float(validation["override_pct_change"]),
            guardrail_warning=validation["guardrail_warning"],
        )
        return {"success": True, "data": result}

    @application.post("/api/v1/forecasts/details/{detail_id}/reset")
    def reset_forecast_detail(
        detail_id: int,
        payload: Optional[ForecastResetRequest] = None,
    ) -> Dict[str, Any]:
        detail = store.get_forecast_detail_by_id(detail_id)
        if not detail:
            raise HTTPException(status_code=404, detail="Forecast detail record not found.")
        baseline = float(detail["ai_forecast_p50"])
        username = payload.plannerUsername if payload else "planner_minhkien"
        result = _apply_consensus_and_recompute(
            detail=detail,
            target_forecast=baseline,
            reason_code="RESET_TO_AI_BASELINE",
            planner_note="Khôi phục về AI P50 baseline",
            planner_username=username,
            is_overridden=0,
            pct_change=0.0,
            guardrail_warning=None,
        )
        return {"success": True, "data": result}

    @application.get("/api/v1/inventory/replenishment-suggestions")
    def get_replenishment_suggestions(
        locationId: Optional[str] = None,
        alertStatus: Optional[str] = None,
        abcClass: Optional[str] = None,
        supplierId: Optional[str] = None,
        page: int = Query(default=1, ge=1),
        limit: int = Query(default=20, ge=1, le=200),
    ) -> Dict[str, Any]:
        alert_list = [s.strip() for s in alertStatus.split(",") if s.strip()] if alertStatus else None
        abc_list = [s.strip() for s in abcClass.split(",") if s.strip()] if abcClass else None
        result = store.list_inventory_policies(
            location_id=locationId,
            alert_statuses=alert_list,
            abc_classes=abc_list,
            supplier_id=supplierId,
            page=page,
            limit=limit,
        )
        summary = result["summary"]
        return {
            "success": True,
            "data": {
                "summaryKpis": {
                    "totalSkusEvaluated": int(summary.get("total_skus") or 0),
                    "criticalStockoutRiskCount": int(summary.get("critical_count") or 0),
                    "warningReorderNowCount": int(summary.get("warning_count") or 0),
                    "healthyStockCount": int(summary.get("healthy_count") or 0),
                    "overstockCount": int(summary.get("overstock_count") or 0),
                    "totalRecommendedPurchaseValueVnd": int(summary.get("total_order_value") or 0),
                },
                "items": result["items"],
            },
            "pagination": {
                "page": result["page"],
                "limit": result["limit"],
                "total": result["total"],
            },
        }

    @application.post("/api/v1/requisitions/generate")
    def generate_requisitions(createdBy: str = Query(default="planner_minhkien")) -> Dict[str, Any]:
        all_policies = store.list_inventory_policies(page=1, limit=1000)["items"]
        if not all_policies:
            return {"success": True, "data": {"generatedCount": 0, "items": []}}
        plan_df = pd.DataFrame(all_policies)
        plan_df = plan_df.rename(columns={"location_id": "store_id"})
        active_run = store.get_active_run()
        run_id = active_run["run_id"] if active_run else "seed-run-001"
        pr_headers_df, pr_items_df = requisition_pkg.aggregate_requisitions_from_plan(
            plan_df=plan_df,
            run_id=run_id,
            created_by=createdBy,
        )
        store.replace_requisitions(pr_headers_df, pr_items_df)
        return {
            "success": True,
            "data": {
                "generatedCount": int(len(pr_headers_df)),
                "items": store.list_requisitions(),
            },
        }

    @application.get("/api/v1/requisitions")
    def list_requisitions(
        statusFilter: Optional[str] = Query(default=None, alias="status"),
        locationId: Optional[str] = None,
    ) -> Dict[str, Any]:
        return {
            "success": True,
            "data": store.list_requisitions(status=statusFilter, location_id=locationId),
        }

    @application.get("/api/v1/requisitions/{requisition_id}")
    def get_requisition_detail(requisition_id: str) -> Dict[str, Any]:
        detail = store.get_requisition_with_items(requisition_id)
        if not detail:
            raise HTTPException(status_code=404, detail="Purchase requisition not found.")
        return {
            "success": True,
            "data": detail,
        }

    @application.patch("/api/v1/requisitions/{requisition_id}/items/{pr_item_id}")
    def adjust_requisition_item_qty(
        requisition_id: str,
        pr_item_id: str,
        payload: RequisitionItemQtyRequest,
    ) -> Dict[str, Any]:
        try:
            updated = store.update_requisition_item_qty(
                requisition_id=requisition_id,
                pr_item_id=pr_item_id,
                planner_final_qty=payload.plannerFinalQty,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))
        except KeyError as exc:
            raise HTTPException(status_code=404, detail=str(exc))
        if not updated:
            raise HTTPException(status_code=404, detail="Purchase requisition not found.")
        return {
            "success": True,
            "data": updated,
        }

    @application.patch("/api/v1/requisitions/{requisition_id}/decision")
    def decide_requisition(requisition_id: str, payload: RequisitionDecisionRequest) -> Dict[str, Any]:
        existing = store.get_requisition_with_items(requisition_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Purchase requisition not found.")
        try:
            next_status = requisition_pkg.transition_requisition_status(existing["status"], payload.action)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

        updated = store.update_requisition_decision(
            requisition_id=requisition_id,
            new_status=next_status,
            approved_by=payload.approvedBy,
            approval_note=payload.approvalNote,
        )
        return {
            "success": True,
            "data": updated,
        }

    return application


app = create_app()
