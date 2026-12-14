from typing import Dict, Optional, Sequence
import numpy as np
from .metrics import compute_wmape

OVERRIDE_REASON_CODES = (
    "LOCAL_MARKETING_EVENT",
    "COMPETITOR_DISRUPTION",
    "WEATHER_ANOMALY",
    "SUPPLIER_PROMO_DEAL",
    "STOCKOUT_RECOVERY_FIX",
    "EXECUTIVE_SALES_TARGET",
)


def validate_override_payload(
    reason_code: str,
    new_forecast_value: float,
    ai_baseline_value: float,
) -> Dict[str, object]:
    if reason_code not in OVERRIDE_REASON_CODES:
        raise ValueError(f"Unsupported override reason code: {reason_code}")
    if new_forecast_value < 0.0:
        raise ValueError("Overridden forecast value must be non-negative.")

    baseline = max(1.0, float(ai_baseline_value))
    pct_change = round(((float(new_forecast_value) - float(ai_baseline_value)) / baseline) * 100.0, 2)
    guardrail_warning: Optional[str] = "HIGH_DEVIATION_OVER_50_PCT" if abs(pct_change) > 50.0 else None

    return {
        "valid": True,
        "override_pct_change": pct_change,
        "guardrail_warning": guardrail_warning,
    }


def compute_fva_metrics(
    y_true: Sequence[float],
    ai_forecast: Sequence[float],
    consensus_forecast: Sequence[float],
) -> Dict[str, object]:
    actual_arr = np.asarray(y_true, dtype=float)
    ai_arr = np.asarray(ai_forecast, dtype=float)
    consensus_arr = np.asarray(consensus_forecast, dtype=float)

    wmape_ai = compute_wmape(actual_arr, ai_arr)
    wmape_consensus = compute_wmape(actual_arr, consensus_arr)
    fva_abs = wmape_ai - wmape_consensus
    fva_rel = (fva_abs / wmape_ai * 100.0) if wmape_ai > 1e-9 else 0.0
    delta_units = float(np.sum(np.abs(actual_arr - ai_arr)) - np.sum(np.abs(actual_arr - consensus_arr)))

    if fva_abs > 0.05:
        status = "POSITIVE_VALUE_ADDED"
    elif fva_abs < -0.05:
        status = "DESTRUCTIVE_OVERRIDE"
    else:
        status = "NEUTRAL"

    return {
        "wmapeAiPct": round(wmape_ai, 2),
        "wmapeConsensusPct": round(wmape_consensus, 2),
        "fvaAbsPct": round(fva_abs, 2),
        "fvaRelPct": round(fva_rel, 2),
        "deltaErrorUnits": round(delta_units, 2),
        "valueStatus": status,
    }
