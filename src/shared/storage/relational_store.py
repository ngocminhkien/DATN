import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
import pandas as pd


class SupplyChainStore:
    def __init__(self, db_path: str = "data/processed/supply_chain.db"):
        self.db_path = db_path
        Path(db_path).parent.mkdir(parents=True, exist_ok=True)
        self.initialize_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA foreign_keys=ON;")
        return conn

    def initialize_schema(self) -> None:
        with self.connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS forecast_runs (
                    run_id TEXT PRIMARY KEY,
                    status TEXT NOT NULL,
                    horizon_days INTEGER NOT NULL,
                    cutoff_date TEXT NOT NULL,
                    progress_pct INTEGER NOT NULL DEFAULT 0,
                    current_step TEXT NOT NULL,
                    is_active_champion INTEGER NOT NULL DEFAULT 0,
                    runtime_parameters TEXT,
                    benchmark_summary TEXT,
                    error_message TEXT,
                    triggered_by TEXT NOT NULL,
                    started_at TEXT NOT NULL,
                    completed_at TEXT
                );

                CREATE TABLE IF NOT EXISTS abc_xyz_classifications (
                    location_id TEXT NOT NULL,
                    sku_id TEXT NOT NULL,
                    category_id TEXT NOT NULL,
                    category_name TEXT NOT NULL,
                    product_name TEXT NOT NULL,
                    supplier_id TEXT NOT NULL,
                    total_revenue_vnd INTEGER NOT NULL,
                    revenue_share_pct REAL NOT NULL,
                    cumulative_revenue_pct REAL NOT NULL,
                    abc_class TEXT NOT NULL,
                    mean_daily_demand REAL NOT NULL,
                    std_daily_demand REAL NOT NULL,
                    cv_value REAL NOT NULL,
                    xyz_class TEXT NOT NULL,
                    matrix_class TEXT NOT NULL,
                    target_service_level REAL NOT NULL,
                    z_score REAL NOT NULL,
                    cutoff_date TEXT NOT NULL,
                    PRIMARY KEY (location_id, sku_id)
                );

                CREATE TABLE IF NOT EXISTS forecast_details (
                    detail_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    run_id TEXT NOT NULL,
                    location_id TEXT NOT NULL,
                    sku_id TEXT NOT NULL,
                    category_id TEXT NOT NULL,
                    category_name TEXT NOT NULL,
                    product_name TEXT NOT NULL,
                    supplier_id TEXT NOT NULL,
                    target_date TEXT NOT NULL,
                    champion_model TEXT NOT NULL,
                    tier1_ma_forecast REAL NOT NULL,
                    tier2_hw_forecast REAL NOT NULL,
                    ai_forecast_p50 REAL NOT NULL,
                    ai_bound_p10 REAL NOT NULL,
                    ai_bound_p90 REAL NOT NULL,
                    consensus_forecast REAL NOT NULL,
                    is_overridden INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL,
                    UNIQUE (run_id, location_id, sku_id, target_date)
                );

                CREATE TABLE IF NOT EXISTS forecast_overrides (
                    override_id TEXT PRIMARY KEY,
                    detail_id INTEGER NOT NULL,
                    location_id TEXT NOT NULL,
                    sku_id TEXT NOT NULL,
                    target_date TEXT NOT NULL,
                    previous_forecast REAL NOT NULL,
                    overridden_forecast REAL NOT NULL,
                    reason_code TEXT NOT NULL,
                    planner_note TEXT,
                    planner_username TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS inventory_policies (
                    location_id TEXT NOT NULL,
                    sku_id TEXT NOT NULL,
                    active_run_id TEXT NOT NULL,
                    category_id TEXT NOT NULL,
                    category_name TEXT NOT NULL,
                    product_name TEXT NOT NULL,
                    supplier_id TEXT NOT NULL,
                    supplier_name TEXT NOT NULL,
                    abc_class TEXT NOT NULL,
                    xyz_class TEXT NOT NULL,
                    matrix_class TEXT NOT NULL,
                    target_service_level REAL NOT NULL,
                    z_score REAL NOT NULL,
                    champion_model TEXT NOT NULL,
                    forecast_rmse_error REAL NOT NULL,
                    lead_time_mean_days REAL NOT NULL,
                    lead_time_std_days REAL NOT NULL,
                    review_period_days INTEGER NOT NULL,
                    case_pack_size INTEGER NOT NULL,
                    min_order_qty INTEGER NOT NULL,
                    shelf_life_days INTEGER NOT NULL,
                    unit_cost_vnd INTEGER NOT NULL,
                    selling_price_vnd INTEGER NOT NULL,
                    on_hand_qty INTEGER NOT NULL,
                    on_order_qty INTEGER NOT NULL,
                    reserved_qty INTEGER NOT NULL,
                    inventory_position INTEGER NOT NULL,
                    mean_daily_lead_demand REAL NOT NULL,
                    lead_time_demand_forecast INTEGER NOT NULL,
                    sigma_ddlt REAL NOT NULL,
                    safety_stock INTEGER NOT NULL,
                    reorder_point INTEGER NOT NULL,
                    order_up_to_level INTEGER NOT NULL,
                    raw_shortfall_qty INTEGER NOT NULL,
                    recommended_order_qty INTEGER NOT NULL,
                    recommended_cases INTEGER NOT NULL,
                    estimated_order_value_vnd INTEGER NOT NULL,
                    days_of_supply REAL NOT NULL,
                    stock_alert_status TEXT NOT NULL,
                    is_cold_start INTEGER NOT NULL DEFAULT 0,
                    calculated_at TEXT NOT NULL,
                    PRIMARY KEY (location_id, sku_id)
                );

                CREATE TABLE IF NOT EXISTS purchase_requisitions (
                    requisition_id TEXT PRIMARY KEY,
                    pr_code TEXT UNIQUE NOT NULL,
                    location_id TEXT NOT NULL,
                    supplier_id TEXT NOT NULL,
                    supplier_name TEXT NOT NULL,
                    run_id TEXT NOT NULL,
                    status TEXT NOT NULL,
                    total_skus INTEGER NOT NULL,
                    total_units INTEGER NOT NULL,
                    total_cases INTEGER NOT NULL,
                    total_order_value_vnd INTEGER NOT NULL,
                    expected_delivery_date TEXT NOT NULL,
                    created_by TEXT NOT NULL,
                    approved_by TEXT,
                    approval_note TEXT,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS purchase_requisition_items (
                    pr_item_id TEXT PRIMARY KEY,
                    requisition_id TEXT NOT NULL,
                    pr_code TEXT NOT NULL,
                    sku_id TEXT NOT NULL,
                    product_name TEXT NOT NULL,
                    current_ip INTEGER NOT NULL,
                    safety_stock INTEGER NOT NULL,
                    reorder_point INTEGER NOT NULL,
                    order_up_to_level INTEGER NOT NULL,
                    system_recommended_qty INTEGER NOT NULL,
                    planner_final_qty INTEGER NOT NULL,
                    case_pack_size INTEGER NOT NULL,
                    ordered_cases INTEGER NOT NULL,
                    unit_cost_vnd INTEGER NOT NULL,
                    line_total_vnd INTEGER NOT NULL
                );

                CREATE INDEX IF NOT EXISTS idx_forecast_details_lookup
                    ON forecast_details (run_id, location_id, sku_id, target_date);
                CREATE INDEX IF NOT EXISTS idx_inv_policies_alert
                    ON inventory_policies (location_id, stock_alert_status, matrix_class);
                """
            )

    def seed_from_processed_parquets(self, processed_dir: str = "data/processed", force_reseed: bool = False) -> bool:
        base = Path(processed_dir)
        abc_path = base / "abc_xyz_classification.parquet"
        forecast_path = base / "forecast_results_detail.parquet"
        policy_path = base / "replenishment_plan_rop.parquet"
        benchmark_path = base / "benchmark_summary.json"
        pr_path = base / "purchase_requisitions.parquet"
        pr_items_path = base / "purchase_requisition_items.parquet"

        if not (abc_path.exists() and forecast_path.exists() and policy_path.exists()):
            return False

        with self.connect() as conn:
            existing_runs = conn.execute("SELECT COUNT(*) FROM forecast_runs").fetchone()[0]
            if existing_runs > 0 and not force_reseed:
                return False

            now_iso = datetime.now(timezone.utc).isoformat()
            seed_run_id = "seed-run-001"
            benchmark_json = benchmark_path.read_text(encoding="utf-8") if benchmark_path.exists() else "{}"

            conn.execute("DELETE FROM forecast_runs")
            conn.execute("DELETE FROM abc_xyz_classifications")
            conn.execute("DELETE FROM forecast_details")
            conn.execute("DELETE FROM forecast_overrides")
            conn.execute("DELETE FROM inventory_policies")
            conn.execute("DELETE FROM purchase_requisitions")
            conn.execute("DELETE FROM purchase_requisition_items")

            conn.execute(
                """
                INSERT INTO forecast_runs (
                    run_id, status, horizon_days, cutoff_date, progress_pct,
                    current_step, is_active_champion, runtime_parameters,
                    benchmark_summary, error_message, triggered_by, started_at, completed_at
                ) VALUES (?, 'COMPLETED', 14, '2026-10-31', 100, 'COMPLETED', 1, ?, ?, NULL, 'system_seed', ?, ?)
                """,
                (seed_run_id, json.dumps({"folds": 4, "trainWindowDays": 730}), benchmark_json, now_iso, now_iso),
            )

            abc_df = pd.read_parquet(abc_path)
            abc_rows = [
                (
                    str(r["store_id"]),
                    str(r["sku_id"]),
                    str(r["category_id"]),
                    str(r["category_name"]),
                    str(r["product_name"]),
                    str(r["supplier_id"]),
                    int(r["total_revenue_vnd"]),
                    float(r["revenue_share_pct"]),
                    float(r["cumulative_revenue_pct"]),
                    str(r["abc_class"]),
                    float(r["mean_daily_demand"]),
                    float(r["std_daily_demand"]),
                    float(r["cv_value"]),
                    str(r["xyz_class"]),
                    str(r["matrix_class"]),
                    float(r["target_service_level"]),
                    float(r["z_score"]),
                    str(r["cutoff_date"]),
                )
                for _, r in abc_df.iterrows()
            ]
            conn.executemany(
                """
                INSERT INTO abc_xyz_classifications VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                abc_rows,
            )

            fc_df = pd.read_parquet(forecast_path)
            fc_rows = [
                (
                    seed_run_id,
                    str(r["store_id"]),
                    str(r["sku_id"]),
                    str(r["category_id"]),
                    str(r["category_name"]),
                    str(r["product_name"]),
                    str(r["supplier_id"]),
                    str(r["target_date"]),
                    str(r["champion_model"]),
                    float(r["tier1_ma_forecast"]),
                    float(r["tier2_hw_forecast"]),
                    float(r["ai_forecast_p50"]),
                    float(r["ai_bound_p10"]),
                    float(r["ai_bound_p90"]),
                    float(r["consensus_forecast"]),
                    int(bool(r["is_overridden"])),
                    now_iso,
                )
                for _, r in fc_df.iterrows()
            ]
            conn.executemany(
                """
                INSERT INTO forecast_details (
                    run_id, location_id, sku_id, category_id, category_name, product_name,
                    supplier_id, target_date, champion_model, tier1_ma_forecast, tier2_hw_forecast,
                    ai_forecast_p50, ai_bound_p10, ai_bound_p90, consensus_forecast, is_overridden, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                fc_rows,
            )

            pol_df = pd.read_parquet(policy_path)
            pol_rows = [
                (
                    str(r["store_id"]),
                    str(r["sku_id"]),
                    seed_run_id,
                    str(r["category_id"]),
                    str(r["category_name"]),
                    str(r["product_name"]),
                    str(r["supplier_id"]),
                    str(r["supplier_name"]),
                    str(r["abc_class"]),
                    str(r["xyz_class"]),
                    str(r["matrix_class"]),
                    float(r["target_service_level"]),
                    float(r["z_score"]),
                    str(r["champion_model"]),
                    float(r["forecast_rmse_error"]),
                    float(r["lead_time_mean_days"]),
                    float(r["lead_time_std_days"]),
                    int(r["review_period_days"]),
                    int(r["case_pack_size"]),
                    int(r["min_order_qty"]),
                    int(r["shelf_life_days"]),
                    int(r["unit_cost_vnd"]),
                    int(r["selling_price_vnd"]),
                    int(r["on_hand_qty"]),
                    int(r["on_order_qty"]),
                    int(r["reserved_qty"]),
                    int(r["inventory_position"]),
                    float(r["mean_daily_lead_demand"]),
                    int(r["lead_time_demand_forecast"]),
                    float(r["sigma_ddlt"]),
                    int(r["safety_stock"]),
                    int(r["reorder_point"]),
                    int(r["order_up_to_level"]),
                    int(r["raw_shortfall_qty"]),
                    int(r["recommended_order_qty"]),
                    int(r["recommended_cases"]),
                    int(r["estimated_order_value_vnd"]),
                    float(r["days_of_supply"]),
                    str(r["stock_alert_status"]),
                    int(bool(r["is_cold_start"])),
                    now_iso,
                )
                for _, r in pol_df.iterrows()
            ]
            conn.executemany(
                """
                INSERT INTO inventory_policies VALUES (
                    ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
                )
                """,
                pol_rows,
            )

            if pr_path.exists() and pr_items_path.exists():
                pr_df = pd.read_parquet(pr_path)
                if not pr_df.empty:
                    conn.executemany(
                        """
                        INSERT INTO purchase_requisitions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        [
                            (
                                str(r["requisition_id"]),
                                str(r["pr_code"]),
                                str(r["location_id"]),
                                str(r["supplier_id"]),
                                str(r["supplier_name"]),
                                str(r["run_id"]),
                                str(r["status"]),
                                int(r["total_skus"]),
                                int(r["total_units"]),
                                int(r["total_cases"]),
                                int(r["total_order_value_vnd"]),
                                str(r["expected_delivery_date"]),
                                str(r["created_by"]),
                                str(r["approved_by"]),
                                str(r["approval_note"]),
                                str(r["created_at"]),
                                str(r["updated_at"]),
                            )
                            for _, r in pr_df.iterrows()
                        ],
                    )
                pri_df = pd.read_parquet(pr_items_path)
                if not pri_df.empty:
                    conn.executemany(
                        """
                        INSERT INTO purchase_requisition_items VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        [
                            (
                                str(r["pr_item_id"]),
                                str(r["requisition_id"]),
                                str(r["pr_code"]),
                                str(r["sku_id"]),
                                str(r["product_name"]),
                                int(r["current_ip"]),
                                int(r["safety_stock"]),
                                int(r["reorder_point"]),
                                int(r["order_up_to_level"]),
                                int(r["system_recommended_qty"]),
                                int(r["planner_final_qty"]),
                                int(r["case_pack_size"]),
                                int(r["ordered_cases"]),
                                int(r["unit_cost_vnd"]),
                                int(r["line_total_vnd"]),
                            )
                            for _, r in pri_df.iterrows()
                        ],
                    )
            return True

    @staticmethod
    def _decode_json_field(raw_value: Any) -> Any:
        value = raw_value
        for _ in range(3):
            if not isinstance(value, str):
                break
            stripped = value.strip()
            if not stripped:
                return {}
            try:
                value = json.loads(stripped)
            except json.JSONDecodeError:
                return raw_value
        return value

    def get_active_run(self) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT * FROM forecast_runs WHERE is_active_champion = 1 ORDER BY started_at DESC LIMIT 1"
            ).fetchone()
            if not row:
                return None
            item = dict(row)
            if item.get("benchmark_summary") is not None:
                item["benchmark_summary"] = self._decode_json_field(item["benchmark_summary"])
            if item.get("runtime_parameters") is not None:
                item["runtime_parameters"] = self._decode_json_field(item["runtime_parameters"])
            return item

    def get_running_job(self) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT * FROM forecast_runs WHERE status IN ('PENDING', 'RUNNING') ORDER BY started_at DESC LIMIT 1"
            ).fetchone()
            return dict(row) if row else None

    def create_forecast_run(
        self,
        run_id: str,
        horizon_days: int,
        cutoff_date: str,
        runtime_parameters: Dict[str, Any],
        triggered_by: str,
    ) -> Dict[str, Any]:
        now_iso = datetime.now(timezone.utc).isoformat()
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO forecast_runs (
                    run_id, status, horizon_days, cutoff_date, progress_pct,
                    current_step, is_active_champion, runtime_parameters,
                    benchmark_summary, error_message, triggered_by, started_at, completed_at
                ) VALUES (?, 'PENDING', ?, ?, 0, 'QUEUED_FOR_EXECUTION', 0, ?, NULL, NULL, ?, ?, NULL)
                """,
                (run_id, horizon_days, cutoff_date, json.dumps(runtime_parameters), triggered_by, now_iso),
            )
        return self.get_forecast_run(run_id)

    def update_forecast_run_progress(
        self,
        run_id: str,
        status: str,
        progress_pct: int,
        current_step: str,
        benchmark_summary: Optional[Dict[str, Any]] = None,
        error_message: Optional[str] = None,
        promote_champion: bool = False,
    ) -> None:
        now_iso = datetime.now(timezone.utc).isoformat()
        normalized_benchmark = (
            self._decode_json_field(benchmark_summary)
            if isinstance(benchmark_summary, str)
            else benchmark_summary
        )
        with self.connect() as conn:
            if promote_champion:
                target_count = conn.execute(
                    "SELECT COUNT(*) FROM forecast_details WHERE run_id = ?",
                    (run_id,),
                ).fetchone()[0]
                if target_count == 0:
                    prev_row = conn.execute(
                        "SELECT run_id FROM forecast_runs WHERE is_active_champion = 1 ORDER BY started_at DESC LIMIT 1"
                    ).fetchone()
                    source_run_id = str(prev_row["run_id"]) if prev_row else "seed-run-001"
                    conn.execute(
                        """
                        INSERT INTO forecast_details (
                            run_id, location_id, sku_id, category_id, category_name,
                            product_name, supplier_id, target_date, champion_model,
                            tier1_ma_forecast, tier2_hw_forecast, ai_forecast_p50,
                            ai_bound_p10, ai_bound_p90, consensus_forecast, is_overridden, updated_at
                        )
                        SELECT
                            ?, location_id, sku_id, category_id, category_name,
                            product_name, supplier_id, target_date, champion_model,
                            tier1_ma_forecast, tier2_hw_forecast, ai_forecast_p50,
                            ai_bound_p10, ai_bound_p90, consensus_forecast, is_overridden, ?
                        FROM forecast_details
                        WHERE run_id = ?
                        """,
                        (run_id, now_iso, source_run_id),
                    )
                conn.execute("UPDATE forecast_runs SET is_active_champion = 0 WHERE is_active_champion = 1")
            conn.execute(
                """
                UPDATE forecast_runs
                SET status = ?,
                    progress_pct = ?,
                    current_step = ?,
                    benchmark_summary = COALESCE(?, benchmark_summary),
                    error_message = ?,
                    is_active_champion = CASE WHEN ? = 1 THEN 1 ELSE is_active_champion END,
                    completed_at = CASE WHEN ? IN ('COMPLETED', 'FAILED') THEN ? ELSE completed_at END
                WHERE run_id = ?
                """,
                (
                    status,
                    progress_pct,
                    current_step,
                    json.dumps(normalized_benchmark) if normalized_benchmark is not None else None,
                    error_message,
                    1 if promote_champion else 0,
                    status,
                    now_iso,
                    run_id,
                ),
            )

    def get_forecast_run(self, run_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM forecast_runs WHERE run_id = ?", (run_id,)).fetchone()
            if not row:
                return None
            item = dict(row)
            if item.get("benchmark_summary"):
                item["benchmark_summary"] = self._decode_json_field(item["benchmark_summary"])
            if item.get("runtime_parameters"):
                item["runtime_parameters"] = self._decode_json_field(item["runtime_parameters"])
            return item

    def list_forecast_runs(self, limit: int = 20) -> List[Dict[str, Any]]:
        with self.connect() as conn:
            rows = conn.execute(
                "SELECT * FROM forecast_runs ORDER BY started_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
            items = []
            for row in rows:
                d = dict(row)
                if d.get("benchmark_summary"):
                    d["benchmark_summary"] = self._decode_json_field(d["benchmark_summary"])
                items.append(d)
            return items

    def list_abc_xyz(
        self,
        location_id: Optional[str] = None,
        abc_class: Optional[str] = None,
        xyz_class: Optional[str] = None,
        category_id: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        clauses = ["1=1"]
        params: List[Any] = []
        if location_id:
            clauses.append("location_id = ?")
            params.append(location_id)
        if abc_class:
            clauses.append("abc_class = ?")
            params.append(abc_class)
        if xyz_class:
            clauses.append("xyz_class = ?")
            params.append(xyz_class)
        if category_id:
            clauses.append("category_id = ?")
            params.append(category_id)
        if search:
            clauses.append("(sku_id LIKE ? OR product_name LIKE ?)")
            params.extend([f"%{search}%", f"%{search}%"])

        sql = f"SELECT * FROM abc_xyz_classifications WHERE {' AND '.join(clauses)} ORDER BY total_revenue_vnd DESC"
        with self.connect() as conn:
            return [dict(r) for r in conn.execute(sql, params).fetchall()]

    def list_inventory_policies(
        self,
        location_id: Optional[str] = None,
        alert_statuses: Optional[List[str]] = None,
        abc_classes: Optional[List[str]] = None,
        supplier_id: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> Dict[str, Any]:
        clauses = ["1=1"]
        params: List[Any] = []
        if location_id:
            clauses.append("location_id = ?")
            params.append(location_id)
        if alert_statuses:
            placeholders = ",".join("?" for _ in alert_statuses)
            clauses.append(f"stock_alert_status IN ({placeholders})")
            params.extend(alert_statuses)
        if abc_classes:
            placeholders = ",".join("?" for _ in abc_classes)
            clauses.append(f"abc_class IN ({placeholders})")
            params.extend(abc_classes)
        if supplier_id:
            clauses.append("supplier_id = ?")
            params.append(supplier_id)

        where_sql = " AND ".join(clauses)
        offset = max(0, (page - 1) * limit)

        with self.connect() as conn:
            summary_row = conn.execute(
                """
                SELECT
                    COUNT(*) AS total_skus,
                    SUM(CASE WHEN stock_alert_status = 'CRITICAL' THEN 1 ELSE 0 END) AS critical_count,
                    SUM(CASE WHEN stock_alert_status = 'WARNING' THEN 1 ELSE 0 END) AS warning_count,
                    SUM(CASE WHEN stock_alert_status = 'HEALTHY' THEN 1 ELSE 0 END) AS healthy_count,
                    SUM(CASE WHEN stock_alert_status = 'OVERSTOCK' THEN 1 ELSE 0 END) AS overstock_count,
                    COALESCE(SUM(estimated_order_value_vnd), 0) AS total_order_value
                FROM inventory_policies
                """
            ).fetchone()

            total_filtered = conn.execute(
                f"SELECT COUNT(*) FROM inventory_policies WHERE {where_sql}",
                params,
            ).fetchone()[0]

            items = [
                dict(r)
                for r in conn.execute(
                    f"""
                    SELECT * FROM inventory_policies
                    WHERE {where_sql}
                    ORDER BY estimated_order_value_vnd DESC, location_id ASC, sku_id ASC
                    LIMIT ? OFFSET ?
                    """,
                    [*params, limit, offset],
                ).fetchall()
            ]

        return {
            "summary": dict(summary_row) if summary_row else {},
            "items": items,
            "total": int(total_filtered),
            "page": page,
            "limit": limit,
        }

    def get_forecast_series_for_sku(self, location_id: str, sku_id: str) -> List[Dict[str, Any]]:
        active_run = self.get_active_run()
        with self.connect() as conn:
            if active_run:
                rows = conn.execute(
                    """
                    SELECT * FROM forecast_details
                    WHERE run_id = ? AND location_id = ? AND sku_id = ?
                    ORDER BY target_date ASC
                    """,
                    (active_run["run_id"], location_id, sku_id),
                ).fetchall()
                if rows:
                    return [dict(r) for r in rows]
            fallback = conn.execute(
                """
                SELECT * FROM forecast_details
                WHERE location_id = ? AND sku_id = ?
                ORDER BY updated_at DESC, target_date ASC
                LIMIT 14
                """,
                (location_id, sku_id),
            ).fetchall()
            return sorted([dict(r) for r in fallback], key=lambda x: str(x["target_date"]))

    def get_forecast_detail_by_id(self, detail_id: int) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute("SELECT * FROM forecast_details WHERE detail_id = ?", (detail_id,)).fetchone()
            return dict(row) if row else None

    def list_forecast_overrides(self, location_id: Optional[str] = None, sku_id: Optional[str] = None, limit: int = 50) -> List[Dict[str, Any]]:
        clauses = ["1=1"]
        params: List[Any] = []
        if location_id:
            clauses.append("location_id = ?")
            params.append(location_id)
        if sku_id:
            clauses.append("sku_id = ?")
            params.append(sku_id)
        sql = f"SELECT * FROM forecast_overrides WHERE {' AND '.join(clauses)} ORDER BY created_at DESC LIMIT ?"
        params.append(limit)
        with self.connect() as conn:
            return [dict(r) for r in conn.execute(sql, params).fetchall()]

    def get_inventory_policy_by_key(self, location_id: str, sku_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            row = conn.execute(
                "SELECT * FROM inventory_policies WHERE location_id = ? AND sku_id = ?",
                (location_id, sku_id),
            ).fetchone()
            return dict(row) if row else None

    def save_override_and_update_policy(
        self,
        override_id: str,
        detail_id: int,
        location_id: str,
        sku_id: str,
        target_date: str,
        previous_forecast: float,
        overridden_forecast: float,
        reason_code: str,
        planner_note: str,
        planner_username: str,
        updated_policy: Dict[str, Any],
        is_overridden: int = 1,
    ) -> None:
        now_iso = datetime.now(timezone.utc).isoformat()
        with self.connect() as conn:
            conn.execute(
                """
                INSERT INTO forecast_overrides (
                    override_id, detail_id, location_id, sku_id, target_date,
                    previous_forecast, overridden_forecast, reason_code, planner_note,
                    planner_username, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    override_id,
                    detail_id,
                    location_id,
                    sku_id,
                    target_date,
                    previous_forecast,
                    overridden_forecast,
                    reason_code,
                    planner_note,
                    planner_username,
                    now_iso,
                ),
            )
            conn.execute(
                """
                UPDATE forecast_details
                SET consensus_forecast = ?, is_overridden = ?, updated_at = ?
                WHERE detail_id = ?
                """,
                (overridden_forecast, is_overridden, now_iso, detail_id),
            )
            conn.execute(
                """
                UPDATE inventory_policies
                SET mean_daily_lead_demand = ?,
                    lead_time_demand_forecast = ?,
                    sigma_ddlt = ?,
                    safety_stock = ?,
                    reorder_point = ?,
                    order_up_to_level = ?,
                    raw_shortfall_qty = ?,
                    recommended_order_qty = ?,
                    recommended_cases = ?,
                    estimated_order_value_vnd = ?,
                    days_of_supply = ?,
                    stock_alert_status = ?,
                    calculated_at = ?
                WHERE location_id = ? AND sku_id = ?
                """,
                (
                    updated_policy["mean_daily_lead_demand"],
                    updated_policy["lead_time_demand_forecast"],
                    updated_policy["sigma_ddlt"],
                    updated_policy["safety_stock"],
                    updated_policy["reorder_point"],
                    updated_policy["order_up_to_level"],
                    updated_policy["raw_shortfall_qty"],
                    updated_policy["recommended_order_qty"],
                    updated_policy["recommended_cases"],
                    updated_policy["estimated_order_value_vnd"],
                    updated_policy["days_of_supply"],
                    updated_policy["stock_alert_status"],
                    now_iso,
                    location_id,
                    sku_id,
                ),
            )

    def list_requisitions(self, status: Optional[str] = None, location_id: Optional[str] = None) -> List[Dict[str, Any]]:
        clauses = ["1=1"]
        params: List[Any] = []
        if status:
            clauses.append("status = ?")
            params.append(status)
        if location_id:
            clauses.append("location_id = ?")
            params.append(location_id)
        sql = f"SELECT * FROM purchase_requisitions WHERE {' AND '.join(clauses)} ORDER BY total_order_value_vnd DESC"
        with self.connect() as conn:
            return [dict(r) for r in conn.execute(sql, params).fetchall()]

    def get_requisition_with_items(self, requisition_id: str) -> Optional[Dict[str, Any]]:
        with self.connect() as conn:
            header = conn.execute(
                "SELECT * FROM purchase_requisitions WHERE requisition_id = ?",
                (requisition_id,),
            ).fetchone()
            if not header:
                return None
            items = conn.execute(
                "SELECT * FROM purchase_requisition_items WHERE requisition_id = ? ORDER BY line_total_vnd DESC",
                (requisition_id,),
            ).fetchall()
            result = dict(header)
            result["items"] = [dict(i) for i in items]
            return result

    def replace_requisitions(self, pr_headers_df: pd.DataFrame, pr_items_df: pd.DataFrame) -> None:
        with self.connect() as conn:
            conn.execute("DELETE FROM purchase_requisition_items")
            conn.execute("DELETE FROM purchase_requisitions")
            if not pr_headers_df.empty:
                conn.executemany(
                    "INSERT INTO purchase_requisitions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        (
                            str(r["requisition_id"]),
                            str(r["pr_code"]),
                            str(r["location_id"]),
                            str(r["supplier_id"]),
                            str(r["supplier_name"]),
                            str(r["run_id"]),
                            str(r["status"]),
                            int(r["total_skus"]),
                            int(r["total_units"]),
                            int(r["total_cases"]),
                            int(r["total_order_value_vnd"]),
                            str(r["expected_delivery_date"]),
                            str(r["created_by"]),
                            str(r["approved_by"]),
                            str(r["approval_note"]),
                            str(r["created_at"]),
                            str(r["updated_at"]),
                        )
                        for _, r in pr_headers_df.iterrows()
                    ],
                )
            if not pr_items_df.empty:
                conn.executemany(
                    "INSERT INTO purchase_requisition_items VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    [
                        (
                            str(r["pr_item_id"]),
                            str(r["requisition_id"]),
                            str(r["pr_code"]),
                            str(r["sku_id"]),
                            str(r["product_name"]),
                            int(r["current_ip"]),
                            int(r["safety_stock"]),
                            int(r["reorder_point"]),
                            int(r["order_up_to_level"]),
                            int(r["system_recommended_qty"]),
                            int(r["planner_final_qty"]),
                            int(r["case_pack_size"]),
                            int(r["ordered_cases"]),
                            int(r["unit_cost_vnd"]),
                            int(r["line_total_vnd"]),
                        )
                        for _, r in pr_items_df.iterrows()
                    ],
                )

    def update_requisition_decision(
        self,
        requisition_id: str,
        new_status: str,
        approved_by: str,
        approval_note: str,
    ) -> Optional[Dict[str, Any]]:
        now_iso = datetime.now(timezone.utc).isoformat()
        with self.connect() as conn:
            conn.execute(
                """
                UPDATE purchase_requisitions
                SET status = ?, approved_by = ?, approval_note = ?, updated_at = ?
                WHERE requisition_id = ?
                """,
                (new_status, approved_by, approval_note, now_iso, requisition_id),
            )
        return self.get_requisition_with_items(requisition_id)

    def update_requisition_item_qty(
        self,
        requisition_id: str,
        pr_item_id: str,
        planner_final_qty: int,
    ) -> Optional[Dict[str, Any]]:
        now_iso = datetime.now(timezone.utc).isoformat()
        with self.connect() as conn:
            header = conn.execute(
                "SELECT status FROM purchase_requisitions WHERE requisition_id = ?",
                (requisition_id,),
            ).fetchone()
            if not header:
                return None
            if str(header["status"]) != "PENDING_APPROVAL":
                raise ValueError("Only pending approval requisitions can adjust line quantities.")
            line = conn.execute(
                """
                SELECT case_pack_size, unit_cost_vnd
                FROM purchase_requisition_items
                WHERE requisition_id = ? AND pr_item_id = ?
                """,
                (requisition_id, pr_item_id),
            ).fetchone()
            if not line:
                raise KeyError("Requisition line item not found.")

            pack = max(1, int(line["case_pack_size"]))
            sanitized_qty = max(0, int(planner_final_qty))
            if sanitized_qty > 0 and sanitized_qty % pack != 0:
                sanitized_qty = ((sanitized_qty + pack - 1) // pack) * pack
            ordered_cases = sanitized_qty // pack
            line_total_vnd = sanitized_qty * int(line["unit_cost_vnd"])

            conn.execute(
                """
                UPDATE purchase_requisition_items
                SET planner_final_qty = ?, ordered_cases = ?, line_total_vnd = ?
                WHERE requisition_id = ? AND pr_item_id = ?
                """,
                (sanitized_qty, ordered_cases, line_total_vnd, requisition_id, pr_item_id),
            )
            agg = conn.execute(
                """
                SELECT COALESCE(SUM(planner_final_qty), 0) AS units,
                       COALESCE(SUM(ordered_cases), 0) AS cases,
                       COALESCE(SUM(line_total_vnd), 0) AS total_vnd
                FROM purchase_requisition_items
                WHERE requisition_id = ?
                """,
                (requisition_id,),
            ).fetchone()
            conn.execute(
                """
                UPDATE purchase_requisitions
                SET total_units = ?, total_cases = ?, total_order_value_vnd = ?, updated_at = ?
                WHERE requisition_id = ?
                """,
                (
                    int(agg["units"]),
                    int(agg["cases"]),
                    int(agg["total_vnd"]),
                    now_iso,
                    requisition_id,
                ),
            )
        return self.get_requisition_with_items(requisition_id)
