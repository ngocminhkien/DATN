import numpy as np
import pandas as pd


def compute_wmape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    actual = np.asarray(y_true, dtype=float)
    predicted = np.asarray(y_pred, dtype=float)
    denominator = float(np.sum(np.abs(actual)))
    if denominator <= 1e-9:
        return 0.0
    return float((np.sum(np.abs(actual - predicted)) / denominator) * 100.0)


def compute_mae(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    actual = np.asarray(y_true, dtype=float)
    predicted = np.asarray(y_pred, dtype=float)
    if len(actual) == 0:
        return 0.0
    return float(np.mean(np.abs(actual - predicted)))


def compute_rmse(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    actual = np.asarray(y_true, dtype=float)
    predicted = np.asarray(y_pred, dtype=float)
    if len(actual) == 0:
        return 0.0
    return float(np.sqrt(np.mean((actual - predicted) ** 2)))


def compute_forecast_bias(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    actual = np.asarray(y_true, dtype=float)
    predicted = np.asarray(y_pred, dtype=float)
    denominator = float(np.sum(actual))
    if denominator <= 1e-9:
        return 0.0
    return float((np.sum(predicted - actual) / denominator) * 100.0)


def compute_portfolio_wmape(
    df: pd.DataFrame,
    actual_col: str,
    pred_col: str,
    price_col: str = "Selling_Price",
) -> float:
    if df.empty:
        return 0.0
    prices = df[price_col].to_numpy(dtype=float) if price_col in df.columns else np.ones(len(df), dtype=float)
    actual = df[actual_col].to_numpy(dtype=float)
    predicted = df[pred_col].to_numpy(dtype=float)
    weighted_abs_err = float(np.sum(prices * np.abs(actual - predicted)))
    weighted_actual = float(np.sum(prices * actual))
    if weighted_actual <= 1e-9:
        return 0.0
    return float((weighted_abs_err / weighted_actual) * 100.0)
