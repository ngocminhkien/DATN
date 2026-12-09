from datetime import date
from typing import Dict
import numpy as np
import pandas as pd

LUNAR_TET_DATES: Dict[int, date] = {
    2024: date(2024, 2, 10),
    2025: date(2025, 1, 29),
    2026: date(2026, 2, 17),
    2027: date(2027, 2, 6),
    2028: date(2028, 1, 26),
}

VU_LAN_DATES: Dict[int, date] = {
    2024: date(2024, 8, 18),
    2025: date(2025, 9, 6),
    2026: date(2026, 8, 27),
    2027: date(2027, 8, 16),
    2028: date(2028, 9, 3),
}

MID_AUTUMN_DATES: Dict[int, date] = {
    2024: date(2024, 9, 17),
    2025: date(2025, 10, 6),
    2026: date(2026, 9, 25),
    2027: date(2027, 9, 15),
    2028: date(2028, 10, 3),
}


def compute_nearest_tet_offset(target_date: date) -> int:
    offsets = [(target_date - tet_day).days for tet_day in LUNAR_TET_DATES.values()]
    closest = min(offsets, key=lambda diff: abs(diff))
    return closest if -30 <= closest <= 15 else 999


def compute_tet_countdown_intensity(tet_offset: int) -> float:
    if -21 <= tet_offset <= -1:
        return float(np.exp(-((tet_offset + 4.0) ** 2) / (2.0 * (5.5 ** 2))))
    if 0 <= tet_offset <= 3:
        return -1.0
    return 0.0


def detect_major_holiday(target_date: date, tet_offset: int) -> int:
    if -21 <= tet_offset <= 3:
        return 1
    for vu_lan in VU_LAN_DATES.values():
        if -3 <= (target_date - vu_lan).days <= 0:
            return 1
    for mid_autumn in MID_AUTUMN_DATES.values():
        if -7 <= (target_date - mid_autumn).days <= 0:
            return 1
    if (target_date.month == 4 and target_date.day in (29, 30)) or (target_date.month == 5 and target_date.day == 1):
        return 1
    if target_date.month == 9 and target_date.day in (1, 2):
        return 1
    if target_date.month == 1 and target_date.day == 1:
        return 1
    return 0


def build_calendar_feature_lookup(dates: pd.Series) -> pd.DataFrame:
    unique_dates = pd.to_datetime(dates).drop_duplicates().sort_values()
    rows = []
    for ts in unique_dates:
        d = ts.date()
        dow = d.weekday()
        dom = d.day
        woy = int(d.isocalendar().week)
        tet_offset = compute_nearest_tet_offset(d)
        rows.append({
            "date": ts,
            "day_of_week": dow,
            "day_of_month": dom,
            "week_of_year": woy,
            "month": d.month,
            "is_weekend": int(dow >= 5),
            "is_payday_window": int((5 <= dom <= 10) or (dom >= 25)),
            "dow_sin": float(np.sin(2.0 * np.pi * dow / 7.0)),
            "dow_cos": float(np.cos(2.0 * np.pi * dow / 7.0)),
            "dom_sin": float(np.sin(2.0 * np.pi * dom / 31.0)),
            "dom_cos": float(np.cos(2.0 * np.pi * dom / 31.0)),
            "woy_sin": float(np.sin(2.0 * np.pi * woy / 52.0)),
            "woy_cos": float(np.cos(2.0 * np.pi * woy / 52.0)),
            "days_to_lunar_tet": tet_offset,
            "tet_countdown_intensity": compute_tet_countdown_intensity(tet_offset),
            "is_lunar_tet_closed": int(0 <= tet_offset <= 3),
            "is_major_holiday": detect_major_holiday(d, tet_offset),
        })
    return pd.DataFrame(rows)
