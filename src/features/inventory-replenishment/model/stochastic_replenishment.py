import math
from typing import Dict, List, Sequence, Tuple
import numpy as np
import pandas as pd
from .sku_supply_policies import get_sku_packaging_policy, get_supplier_policy


def integrate_demand_over_horizon(forecast_series: Sequence[float], horizon_days: float) -> float:
    values = [max(0.0, float(v)) for v in forecast_series]
    if not values or horizon_days <= 0.0:
        return 0.0
    int_days = int(math.floor(horizon_days))
    frac_day = float(horizon_days - int_days)
    extended = values + [values[-1]] * max(0, int_days + 2 - len(values))
    total = sum(extended[:int_days])
    if frac_day > 1e-9:
        total += frac_day * extended[int_days]
    return float(total)


def compute_sigma_ddlt(
    lead_time_mean: float,
    lead_time_std: float,
    forecast_rmse: float,
    mean_daily_lead_demand: float,
) -> float:
    demand_variance = max(0.0, lead_time_mean) * (max(0.0, forecast_rmse) ** 2)
    lead_time_variance = (max(0.0, mean_daily_lead_demand) ** 2) * (max(0.0, lead_time_std) ** 2)
    return float(math.sqrt(demand_variance + lead_time_variance))


def compute_safety_stock(z_score: float, sigma_ddlt: float) -> int:
    if sigma_ddlt <= 0.0 or z_score <= 0.0:
        return 0
    return int(math.ceil(z_score * sigma_ddlt))


def compute_recommended_order_quantity(
    inventory_position: int,
    reorder_point: int,
    order_up_to_level: int,
    min_order_qty: int,
    case_pack_size: int,
    shelf_life_days: int,
    mean_daily_demand: float,
) -> Tuple[int, int, int]:
    if inventory_position > reorder_point:
        return 0, 0, 0
    raw_shortfall = max(1, order_up_to_level - inventory_position)
    pack = max(1, int(case_pack_size))
    moq = max(pack, int(min_order_qty))
    min_bounded = max(moq, raw_shortfall)
    pack_rounded = int(math.ceil(min_bounded / pack)) * pack

    shelf_cap_units = max(0.0, 0.70 * float(shelf_life_days) * max(0.1, mean_daily_demand) - float(inventory_position))
    shelf_cap_packed = int(math.floor(shelf_cap_units / pack)) * pack
    bounded_cap = max(moq, shelf_cap_packed) if shelf_cap_packed >= moq else pack_rounded
    final_roq = min(pack_rounded, bounded_cap)
    order_cases = final_roq // pack
    return int(raw_shortfall), int(final_roq), int(order_cases)


def classify_stock_alert_status(
    on_hand_qty: int,
    inventory_position: int,
    safety_stock: int,
    reorder_point: int,
    order_up_to_level: int,
    lead_time_mean: float,
    mean_daily_demand: float,
) -> Tuple[str, float]:
    daily_rate = max(0.1, float(mean_daily_demand))
    days_of_supply = round(float(on_hand_qty) / daily_rate, 1)
    if on_hand_qty <= safety_stock or days_of_supply < lead_time_mean:
        return "CRITICAL", days_of_supply
    if inventory_position <= reorder_point:
        return "WARNING", days_of_supply
    if inventory_position > int(order_up_to_level * 1.25) or days_of_supply > 45.0:
        return "OVERSTOCK", days_of_supply
    return "HEALTHY", days_of_supply


def compute_cold_start_parameters(
    days_of_history: int,
    peer_forecasts: Sequence[Sequence[float]],
    peer_cv_errors: Sequence[float],
    observed_rmse: float,
    horizon_days: int = 14,
) -> Tuple[List[float], float, bool]:
    if not peer_forecasts:
        cold_series = [10.0] * horizon_days
    else:
        matrix = np.asarray(peer_forecasts, dtype=float)
        cold_series = [round(float(v), 2) for v in np.median(matrix, axis=0)]

    mean_cold_demand = max(1.0, float(np.mean(cold_series)))
    median_peer_cv = float(np.median(peer_cv_errors)) if peer_cv_errors else 0.25
    sigma_cold = mean_cold_demand * median_peer_cv * 1.25

    if days_of_history <= 7:
        return cold_series, round(sigma_cold, 4), True
    if days_of_history < 30:
        weight = float(days_of_history) / 30.0
        blended_sigma = (1.0 - weight) * sigma_cold + weight * max(0.0, float(observed_rmse))
        return cold_series, round(blended_sigma, 4), True
    return cold_series, round(max(0.0, float(observed_rmse)), 4), False


def evaluate_single_policy(
    forecast_series: Sequence[float],
    rmse_error: float,
    z_score: float,
    lead_time_mean: float,
    lead_time_std: float,
    review_period_days: int,
    on_hand_qty: int,
    on_order_qty: int,
    reserved_qty: int,
    min_order_qty: int,
    case_pack_size: int,
    shelf_life_days: int,
) -> Dict[str, object]:
    lead_time_demand_float = integrate_demand_over_horizon(forecast_series, lead_time_mean)
    lead_review_demand_float = integrate_demand_over_horizon(forecast_series, lead_time_mean + review_period_days)
    mean_daily_lead_demand = lead_time_demand_float / max(1.0, float(lead_time_mean))

    sigma_ddlt = compute_sigma_ddlt(
        lead_time_mean=lead_time_mean,
        lead_time_std=lead_time_std,
        forecast_rmse=rmse_error,
        mean_daily_lead_demand=mean_daily_lead_demand,
    )
    safety_stock = compute_safety_stock(z_score=z_score, sigma_ddlt=sigma_ddlt)
    reorder_point = int(math.ceil(lead_time_demand_float + safety_stock))
    order_up_to_level = int(math.ceil(lead_review_demand_float + safety_stock))
    inventory_position = int(on_hand_qty + on_order_qty - reserved_qty)

    raw_shortfall, roq, order_cases = compute_recommended_order_quantity(
        inventory_position=inventory_position,
        reorder_point=reorder_point,
        order_up_to_level=order_up_to_level,
        min_order_qty=min_order_qty,
        case_pack_size=case_pack_size,
        shelf_life_days=shelf_life_days,
        mean_daily_demand=mean_daily_lead_demand,
    )
    alert_status, days_of_supply = classify_stock_alert_status(
        on_hand_qty=on_hand_qty,
        inventory_position=inventory_position,
        safety_stock=safety_stock,
        reorder_point=reorder_point,
        order_up_to_level=order_up_to_level,
        lead_time_mean=lead_time_mean,
        mean_daily_demand=mean_daily_lead_demand,
    )

    return {
        "lead_time_demand_forecast": int(math.ceil(lead_time_demand_float)),
        "mean_daily_lead_demand": round(mean_daily_lead_demand, 2),
        "sigma_ddlt": round(sigma_ddlt, 3),
        "safety_stock": safety_stock,
        "reorder_point": reorder_point,
        "order_up_to_level": order_up_to_level,
        "inventory_position": inventory_position,
        "raw_shortfall_qty": raw_shortfall,
        "recommended_order_qty": roq,
        "recommended_cases": order_cases,
        "days_of_supply": days_of_supply,
        "stock_alert_status": alert_status,
    }


def calculate_replenishment_plan(
    sales_df: pd.DataFrame,
    abc_xyz_df: pd.DataFrame,
    forecast_df: pd.DataFrame,
    leaderboard_df: pd.DataFrame,
    cutoff_date: str = "2026-10-31",
) -> pd.DataFrame:
    sales_copy = sales_df.copy()
    sales_copy["date"] = pd.to_datetime(sales_copy["date"])
    cutoff_ts = pd.to_datetime(cutoff_date)
    strict_sales = sales_copy[sales_copy["date"] <= cutoff_ts]

    latest_snapshot = (
        strict_sales.sort_values("date")
        .groupby(["store_id", "sku_id"], as_index=False)
        .last()[["store_id", "sku_id", "category_id", "category_name", "product_name", "supplier_id", "Unit_Cost", "Selling_Price", "Current_Stock"]]
    )

    abc_lookup = abc_xyz_df.set_index(["store_id", "sku_id"])
    rmse_lookup = leaderboard_df.set_index(["store_id", "sku_id"])
    forecast_sorted = forecast_df.sort_values(["store_id", "sku_id", "target_date"])
    forecast_groups = {
        key: grp["consensus_forecast"].to_numpy(dtype=float).tolist()
        for key, grp in forecast_sorted.groupby(["store_id", "sku_id"], sort=False)
    }

    rng = np.random.default_rng(42)
    rows = []

    for _, snap in latest_snapshot.iterrows():
        store_id = str(snap["store_id"])
        sku_id = str(snap["sku_id"])
        cat_id = str(snap["category_id"])
        supplier_id = str(snap["supplier_id"])
        on_hand_qty = int(snap["Current_Stock"])
        unit_cost = int(snap["Unit_Cost"])
        selling_price = int(snap["Selling_Price"])

        abc_row = abc_lookup.loc[(store_id, sku_id)]
        rmse_row = rmse_lookup.loc[(store_id, sku_id)]
        abc_class = str(abc_row["abc_class"])
        xyz_class = str(abc_row["xyz_class"])
        matrix_class = str(abc_row["matrix_class"])
        target_service_level = float(abc_row["target_service_level"])
        z_score = float(abc_row["z_score"])
        forecast_rmse = float(rmse_row["champion_rmse"])
        champion_model = str(rmse_row["champion_model"])

        supplier_policy = get_supplier_policy(supplier_id)
        packaging_policy = get_sku_packaging_policy(sku_id, cat_id)
        lt_mean = float(supplier_policy["lead_time_mean_days"])
        lt_std = float(supplier_policy["lead_time_std_days"])
        review_days = int(supplier_policy["review_period_days"])
        pack_size = int(packaging_policy["case_pack_size"])
        moq = int(packaging_policy["min_order_qty"])
        shelf_life = int(packaging_policy["shelf_life_days"])

        forecast_series = forecast_groups.get((store_id, sku_id), [float(abc_row["mean_daily_demand"])] * 14)

        on_order_qty = int(pack_size * int(rng.choice([0, 0, 0, 1, 2])))
        reserved_qty = int(rng.integers(0, max(1, min(on_hand_qty // 10, pack_size)))) if on_hand_qty > pack_size else 0

        metrics = evaluate_single_policy(
            forecast_series=forecast_series,
            rmse_error=forecast_rmse,
            z_score=z_score,
            lead_time_mean=lt_mean,
            lead_time_std=lt_std,
            review_period_days=review_days,
            on_hand_qty=on_hand_qty,
            on_order_qty=on_order_qty,
            reserved_qty=reserved_qty,
            min_order_qty=moq,
            case_pack_size=pack_size,
            shelf_life_days=shelf_life,
        )

        estimated_order_value = int(metrics["recommended_order_qty"]) * unit_cost

        rows.append({
            "store_id": store_id,
            "sku_id": sku_id,
            "category_id": cat_id,
            "category_name": str(snap["category_name"]),
            "product_name": str(snap["product_name"]),
            "supplier_id": supplier_id,
            "supplier_name": str(supplier_policy["supplier_name"]),
            "abc_class": abc_class,
            "xyz_class": xyz_class,
            "matrix_class": matrix_class,
            "target_service_level": target_service_level,
            "z_score": z_score,
            "champion_model": champion_model,
            "forecast_rmse_error": round(forecast_rmse, 3),
            "lead_time_mean_days": lt_mean,
            "lead_time_std_days": lt_std,
            "review_period_days": review_days,
            "case_pack_size": pack_size,
            "min_order_qty": moq,
            "shelf_life_days": shelf_life,
            "unit_cost_vnd": unit_cost,
            "selling_price_vnd": selling_price,
            "on_hand_qty": on_hand_qty,
            "on_order_qty": on_order_qty,
            "reserved_qty": reserved_qty,
            "inventory_position": metrics["inventory_position"],
            "mean_daily_lead_demand": metrics["mean_daily_lead_demand"],
            "lead_time_demand_forecast": metrics["lead_time_demand_forecast"],
            "sigma_ddlt": metrics["sigma_ddlt"],
            "safety_stock": metrics["safety_stock"],
            "reorder_point": metrics["reorder_point"],
            "order_up_to_level": metrics["order_up_to_level"],
            "raw_shortfall_qty": metrics["raw_shortfall_qty"],
            "recommended_order_qty": metrics["recommended_order_qty"],
            "recommended_cases": metrics["recommended_cases"],
            "estimated_order_value_vnd": estimated_order_value,
            "days_of_supply": metrics["days_of_supply"],
            "stock_alert_status": metrics["stock_alert_status"],
            "is_cold_start": False,
        })

    return pd.DataFrame(rows).sort_values(
        by=["estimated_order_value_vnd", "store_id", "sku_id"],
        ascending=[False, True, True],
    ).reset_index(drop=True)
