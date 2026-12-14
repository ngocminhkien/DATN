import math
import uuid
from datetime import datetime, timezone
from typing import Tuple
import pandas as pd

VALID_REQUISITION_TRANSITIONS = {
    "DRAFT": {"PENDING_APPROVAL", "APPROVED", "REJECTED"},
    "PENDING_APPROVAL": {"APPROVED", "REJECTED"},
}


def transition_requisition_status(current_status: str, target_status: str) -> str:
    allowed = VALID_REQUISITION_TRANSITIONS.get(current_status, set())
    if target_status not in allowed:
        raise ValueError(f"Invalid requisition transition from {current_status} to {target_status}.")
    return target_status


def aggregate_requisitions_from_plan(
    plan_df: pd.DataFrame,
    run_id: str = "seed-run-001",
    created_by: str = "planner_minhkien",
    cutoff_date: str = "2026-10-31",
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    actionable = plan_df[plan_df["recommended_order_qty"] > 0].copy()
    if actionable.empty:
        return pd.DataFrame(), pd.DataFrame()

    cutoff_ts = pd.to_datetime(cutoff_date)
    date_tag = cutoff_ts.strftime("%Y%m%d")
    now_iso = datetime.now(timezone.utc).isoformat()

    pr_headers = []
    pr_items = []
    seq = 1

    for (store_id, supplier_id), grp in actionable.groupby(["store_id", "supplier_id"], sort=True):
        req_id = str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{run_id}-{store_id}-{supplier_id}"))
        pr_code = f"PR-{date_tag}-{seq:03d}"
        seq += 1

        lt_days = int(math.ceil(float(grp["lead_time_mean_days"].iloc[0])))
        expected_date = (cutoff_ts + pd.Timedelta(days=lt_days)).strftime("%Y-%m-%d")

        pr_headers.append({
            "requisition_id": req_id,
            "pr_code": pr_code,
            "location_id": str(store_id),
            "supplier_id": str(supplier_id),
            "supplier_name": str(grp["supplier_name"].iloc[0]),
            "run_id": run_id,
            "status": "PENDING_APPROVAL",
            "total_skus": int(len(grp)),
            "total_units": int(grp["recommended_order_qty"].sum()),
            "total_cases": int(grp["recommended_cases"].sum()),
            "total_order_value_vnd": int(grp["estimated_order_value_vnd"].sum()),
            "expected_delivery_date": expected_date,
            "created_by": created_by,
            "approved_by": "",
            "approval_note": "",
            "created_at": now_iso,
            "updated_at": now_iso,
        })

        for _, row in grp.iterrows():
            pr_items.append({
                "pr_item_id": str(uuid.uuid5(uuid.NAMESPACE_DNS, f"{req_id}-{row['sku_id']}")),
                "requisition_id": req_id,
                "pr_code": pr_code,
                "sku_id": str(row["sku_id"]),
                "product_name": str(row["product_name"]),
                "current_ip": int(row["inventory_position"]),
                "safety_stock": int(row["safety_stock"]),
                "reorder_point": int(row["reorder_point"]),
                "order_up_to_level": int(row["order_up_to_level"]),
                "system_recommended_qty": int(row["recommended_order_qty"]),
                "planner_final_qty": int(row["recommended_order_qty"]),
                "case_pack_size": int(row["case_pack_size"]),
                "ordered_cases": int(row["recommended_cases"]),
                "unit_cost_vnd": int(row["unit_cost_vnd"]),
                "line_total_vnd": int(row["estimated_order_value_vnd"]),
            })

    return pd.DataFrame(pr_headers), pd.DataFrame(pr_items)
