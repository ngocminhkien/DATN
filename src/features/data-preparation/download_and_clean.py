import os
from pathlib import Path
import numpy as np
import pandas as pd

KAGGLE_COMPETITION_SLUG = "demand-forecasting-kernels-only"
KAGGLE_DOWNLOAD_COMMAND = "kaggle competitions download -c demand-forecasting-kernels-only -p data/raw"
KAGGLE_COMPETITION_URL = "https://www.kaggle.com/competitions/demand-forecasting-kernels-only"

def generate_synthetic_raw_data(raw_data_path: str = "data/raw/train.csv") -> pd.DataFrame:
    output_directory = os.path.dirname(raw_data_path)
    if output_directory:
        os.makedirs(output_directory, exist_ok=True)
    
    dates = pd.date_range("2013-01-01", "2017-12-31", freq="D")
    stores = np.arange(1, 11)
    items = np.arange(1, 51)
    
    date_grid = np.repeat(dates, len(stores) * len(items))
    store_grid = np.tile(np.repeat(stores, len(items)), len(dates))
    item_grid = np.tile(items, len(dates) * len(stores))
    
    base_demand = 18.0 + 1.35 * item_grid
    store_multipliers = np.array([0.85, 1.25, 1.10, 0.95, 0.80, 1.30, 0.90, 1.20, 1.05, 1.15])
    store_factor = store_multipliers[store_grid - 1]
    
    days_since_start = (date_grid - pd.to_datetime("2013-01-01")).days.to_numpy()
    trend_factor = 1.0 + 0.04 * (days_since_start / 365.0)
    
    day_of_year = date_grid.day_of_year.to_numpy() if hasattr(date_grid, "day_of_year") else date_grid.dayofyear.to_numpy()
    annual_seasonality = 1.0 + 0.28 * np.sin(2.0 * np.pi * (day_of_year - 80) / 365.0)
    
    dow_multipliers = np.array([0.82, 0.88, 0.90, 0.94, 1.15, 1.32, 1.24])
    dow = date_grid.day_of_week.to_numpy() if hasattr(date_grid, "day_of_week") else date_grid.dayofweek.to_numpy()
    weekly_seasonality = dow_multipliers[dow]
    
    expected_sales = base_demand * store_factor * trend_factor * annual_seasonality * weekly_seasonality
    heteroskedastic_noise = np.random.normal(loc=0.0, scale=0.12 * expected_sales)
    sales = np.clip(np.round(expected_sales + heteroskedastic_noise), 0, None).astype(int)
    
    synthetic_df = pd.DataFrame({
        "date": date_grid.strftime("%Y-%m-%d"),
        "store": store_grid,
        "item": item_grid,
        "sales": sales
    })
    
    synthetic_df.to_csv(raw_data_path, index=False)
    return synthetic_df

def load_or_generate_raw_data(raw_data_path: str = "data/raw/train.csv") -> pd.DataFrame:
    if not os.path.exists(raw_data_path):
        return generate_synthetic_raw_data(raw_data_path)
    return pd.read_csv(raw_data_path)

def clean_raw_data(df: pd.DataFrame) -> pd.DataFrame:
    cleaned = df.copy()
    cleaned["date"] = pd.to_datetime(cleaned["date"], format="%Y-%m-%d", errors="coerce")
    cleaned = cleaned.dropna(subset=["date", "store", "item"])
    cleaned["store"] = cleaned["store"].astype(int)
    cleaned["item"] = cleaned["item"].astype(int)
    cleaned["sales"] = pd.to_numeric(cleaned["sales"], errors="coerce").fillna(0)
    cleaned["sales"] = cleaned["sales"].clip(lower=0).round().astype(int)
    cleaned = cleaned.drop_duplicates(subset=["date", "store", "item"], keep="first")
    cleaned = cleaned.sort_values(by=["store", "item", "date"]).reset_index(drop=True)
    return cleaned[["date", "store", "item", "sales"]]

def run_download_and_clean(raw_data_path: str = "data/raw/train.csv") -> pd.DataFrame:
    raw_df = load_or_generate_raw_data(raw_data_path)
    return clean_raw_data(raw_df)
