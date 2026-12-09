from typing import Dict, List, Optional, Tuple
import numpy as np
import pandas as pd
from .feature_engineering import append_future_horizon_rows, build_leak_free_features
from .metrics import (
    compute_forecast_bias,
    compute_mae,
    compute_portfolio_wmape,
    compute_rmse,
    compute_wmape,
)
from .tier_models import (
    predict_tier1_seasonal_ma,
    predict_tier2_holt_winters,
    train_and_predict_tier3_lightgbm,
)

MODEL_TIER1 = "TIER1_SMA_4W"
MODEL_TIER2 = "TIER2_HOLT_WINTERS"
MODEL_TIER3 = "TIER3_LIGHTGBM"


def build_sliding_window_folds(
    cutoff_date: str,
    num_folds: int = 4,
    horizon_days: int = 14,
    train_window_days: int = 730,
) -> List[Dict[str, str]]:
    final_cutoff = pd.to_datetime(cutoff_date)
    folds = []
    for offset_idx in range(num_folds, 0, -1):
        val_end = final_cutoff - pd.Timedelta(days=(offset_idx - 1) * horizon_days)
        val_start = val_end - pd.Timedelta(days=horizon_days - 1)
        fold_cutoff = val_start - pd.Timedelta(days=1)
        train_start = fold_cutoff - pd.Timedelta(days=train_window_days - 1)
        folds.append({
            "fold_id": num_folds - offset_idx + 1,
            "train_start": train_start.strftime("%Y-%m-%d"),
            "fold_cutoff": fold_cutoff.strftime("%Y-%m-%d"),
            "val_start": val_start.strftime("%Y-%m-%d"),
            "val_end": val_end.strftime("%Y-%m-%d"),
        })
    return folds


def select_champion_per_series(validation_df: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for (store_id, sku_id), grp in validation_df.groupby(["store_id", "sku_id"], sort=True):
        y_true = grp["actual_demand"].to_numpy(dtype=float)
        p_t1 = grp["tier1_ma_forecast"].to_numpy(dtype=float)
        p_t2 = grp["tier2_hw_forecast"].to_numpy(dtype=float)
        p_t3 = grp["lgbm_p50"].to_numpy(dtype=float)

        metrics_by_model = {
            MODEL_TIER1: (
                compute_wmape(y_true, p_t1),
                compute_mae(y_true, p_t1),
                compute_rmse(y_true, p_t1),
                compute_forecast_bias(y_true, p_t1),
            ),
            MODEL_TIER2: (
                compute_wmape(y_true, p_t2),
                compute_mae(y_true, p_t2),
                compute_rmse(y_true, p_t2),
                compute_forecast_bias(y_true, p_t2),
            ),
            MODEL_TIER3: (
                compute_wmape(y_true, p_t3),
                compute_mae(y_true, p_t3),
                compute_rmse(y_true, p_t3),
                compute_forecast_bias(y_true, p_t3),
            ),
        }

        champion = min(metrics_by_model.keys(), key=lambda m: metrics_by_model[m][0])
        champ_metrics = metrics_by_model[champion]

        rows.append({
            "store_id": store_id,
            "sku_id": sku_id,
            "tier1_wmape": round(metrics_by_model[MODEL_TIER1][0], 4),
            "tier1_mae": round(metrics_by_model[MODEL_TIER1][1], 4),
            "tier1_rmse": round(metrics_by_model[MODEL_TIER1][2], 4),
            "tier1_bias": round(metrics_by_model[MODEL_TIER1][3], 4),
            "tier2_wmape": round(metrics_by_model[MODEL_TIER2][0], 4),
            "tier2_mae": round(metrics_by_model[MODEL_TIER2][1], 4),
            "tier2_rmse": round(metrics_by_model[MODEL_TIER2][2], 4),
            "tier2_bias": round(metrics_by_model[MODEL_TIER2][3], 4),
            "tier3_wmape": round(metrics_by_model[MODEL_TIER3][0], 4),
            "tier3_mae": round(metrics_by_model[MODEL_TIER3][1], 4),
            "tier3_rmse": round(metrics_by_model[MODEL_TIER3][2], 4),
            "tier3_bias": round(metrics_by_model[MODEL_TIER3][3], 4),
            "champion_model": champion,
            "champion_wmape": round(champ_metrics[0], 4),
            "champion_mae": round(champ_metrics[1], 4),
            "champion_rmse": round(champ_metrics[2], 4),
            "champion_bias": round(champ_metrics[3], 4),
        })
    return pd.DataFrame(rows)


def summarize_tier_benchmark(validation_df: pd.DataFrame, leaderboard_df: pd.DataFrame) -> Dict[str, object]:
    y_true = validation_df["actual_demand"].to_numpy(dtype=float)
    win_counts = leaderboard_df["champion_model"].value_counts().to_dict()

    def build_tier_stats(pred_col: str, model_key: str) -> Dict[str, object]:
        preds = validation_df[pred_col].to_numpy(dtype=float)
        return {
            "wmapePct": round(compute_wmape(y_true, preds), 2),
            "portfolioWmapePct": round(compute_portfolio_wmape(validation_df, "actual_demand", pred_col), 2),
            "mae": round(compute_mae(y_true, preds), 3),
            "rmse": round(compute_rmse(y_true, preds), 3),
            "biasPct": round(compute_forecast_bias(y_true, preds), 2),
            "championWinCount": int(win_counts.get(model_key, 0)),
        }

    return {
        "totalSeriesEvaluated": int(len(leaderboard_df)),
        "totalValidationRows": int(len(validation_df)),
        "tierMetrics": {
            "tier1SeasonalMovingAverage": build_tier_stats("tier1_ma_forecast", MODEL_TIER1),
            "tier2HoltWinters": build_tier_stats("tier2_hw_forecast", MODEL_TIER2),
            "tier3LightGbmGlobal": build_tier_stats("lgbm_p50", MODEL_TIER3),
        },
    }


def run_walk_forward_and_forecast(
    sales_df: pd.DataFrame,
    classification_df: Optional[pd.DataFrame] = None,
    cutoff_date: str = "2026-10-31",
    horizon_days: int = 14,
    num_folds: int = 4,
    train_window_days: int = 730,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, Dict[str, object]]:
    df = sales_df.copy()
    df["date"] = pd.to_datetime(df["date"])
    cutoff_ts = pd.to_datetime(cutoff_date)
    historical_pool = df[df["date"] <= cutoff_ts].copy()

    features_pool = build_leak_free_features(
        sales_df=historical_pool,
        classification_df=classification_df,
        horizon_days=horizon_days,
    )

    folds = build_sliding_window_folds(
        cutoff_date=cutoff_date,
        num_folds=num_folds,
        horizon_days=horizon_days,
        train_window_days=train_window_days,
    )

    demand_col = "uncensored_demand" if "uncensored_demand" in features_pool.columns else "sales"
    fold_results = []

    for fold in folds:
        train_start_ts = pd.to_datetime(fold["train_start"])
        fold_cutoff_ts = pd.to_datetime(fold["fold_cutoff"])
        val_start_ts = pd.to_datetime(fold["val_start"])
        val_end_ts = pd.to_datetime(fold["val_end"])

        fold_history_raw = historical_pool[historical_pool["date"] <= fold_cutoff_ts]
        train_feat = features_pool[
            (features_pool["date"] >= train_start_ts) & (features_pool["date"] <= fold_cutoff_ts)
        ]
        val_feat = features_pool[
            (features_pool["date"] >= val_start_ts) & (features_pool["date"] <= val_end_ts)
        ].copy()

        tier1_preds = predict_tier1_seasonal_ma(
            history_df=fold_history_raw,
            target_df=val_feat,
            cutoff_date=fold["fold_cutoff"],
        )
        tier2_preds = predict_tier2_holt_winters(
            history_df=fold_history_raw,
            target_df=val_feat,
            cutoff_date=fold["fold_cutoff"],
            horizon_days=horizon_days,
        )
        p10, p50, p90 = train_and_predict_tier3_lightgbm(
            train_features_df=train_feat,
            target_features_df=val_feat,
        )

        fold_df = pd.DataFrame({
            "fold_id": fold["fold_id"],
            "date": val_feat["date"].dt.strftime("%Y-%m-%d"),
            "store_id": val_feat["store_id"].astype(str),
            "sku_id": val_feat["sku_id"].astype(str),
            "Selling_Price": val_feat["Selling_Price"].to_numpy(dtype=int),
            "actual_demand": val_feat[demand_col].to_numpy(dtype=float),
            "tier1_ma_forecast": tier1_preds,
            "tier2_hw_forecast": tier2_preds,
            "lgbm_p10": p10,
            "lgbm_p50": p50,
            "lgbm_p90": p90,
        })
        fold_results.append(fold_df)
        print(f"Completed Walk-Forward Fold {fold['fold_id']}/{num_folds}", flush=True)

    validation_df = pd.concat(fold_results, ignore_index=True)
    leaderboard_df = select_champion_per_series(validation_df)
    benchmark_summary = summarize_tier_benchmark(validation_df, leaderboard_df)

    final_train_start_ts = cutoff_ts - pd.Timedelta(days=train_window_days - 1)
    final_train_feat = features_pool[
        (features_pool["date"] >= final_train_start_ts) & (features_pool["date"] <= cutoff_ts)
    ]

    tail_history_raw = historical_pool[historical_pool["date"] >= cutoff_ts - pd.Timedelta(days=390)].copy()
    future_combined_raw = append_future_horizon_rows(
        history_df=tail_history_raw,
        cutoff_date=cutoff_date,
        horizon_days=horizon_days,
    )
    future_features_all = build_leak_free_features(
        sales_df=future_combined_raw,
        classification_df=classification_df,
        horizon_days=horizon_days,
    )
    future_target_feat = future_features_all[future_features_all["date"] > cutoff_ts].copy()

    future_t1 = predict_tier1_seasonal_ma(
        history_df=historical_pool,
        target_df=future_target_feat,
        cutoff_date=cutoff_date,
    )
    future_t2 = predict_tier2_holt_winters(
        history_df=historical_pool,
        target_df=future_target_feat,
        cutoff_date=cutoff_date,
        horizon_days=horizon_days,
    )
    fut_p10, fut_p50, fut_p90 = train_and_predict_tier3_lightgbm(
        train_features_df=final_train_feat,
        target_features_df=future_target_feat,
    )

    future_df = pd.DataFrame({
        "store_id": future_target_feat["store_id"].astype(str),
        "sku_id": future_target_feat["sku_id"].astype(str),
        "category_id": future_target_feat["category_id"].astype(str),
        "category_name": future_target_feat["category_name"].astype(str),
        "product_name": future_target_feat["product_name"].astype(str),
        "supplier_id": future_target_feat["supplier_id"].astype(str),
        "target_date": future_target_feat["date"].dt.strftime("%Y-%m-%d"),
        "tier1_ma_forecast": future_t1,
        "tier2_hw_forecast": future_t2,
        "lgbm_p10": fut_p10,
        "lgbm_p50": fut_p50,
        "lgbm_p90": fut_p90,
    })

    future_df = future_df.merge(
        leaderboard_df[["store_id", "sku_id", "champion_model", "champion_rmse"]],
        on=["store_id", "sku_id"],
        how="left",
    )

    conditions = [
        future_df["champion_model"] == MODEL_TIER1,
        future_df["champion_model"] == MODEL_TIER2,
    ]
    choices = [
        future_df["tier1_ma_forecast"],
        future_df["tier2_hw_forecast"],
    ]
    future_df["ai_forecast_p50"] = np.select(conditions, choices, default=future_df["lgbm_p50"])
    future_df["ai_bound_p10"] = np.round(np.minimum(future_df["lgbm_p10"], future_df["ai_forecast_p50"]), 2)
    future_df["ai_bound_p90"] = np.round(np.maximum(future_df["lgbm_p90"], future_df["ai_forecast_p50"]), 2)
    future_df["consensus_forecast"] = future_df["ai_forecast_p50"]
    future_df["is_overridden"] = False

    return validation_df, leaderboard_df, future_df, benchmark_summary
