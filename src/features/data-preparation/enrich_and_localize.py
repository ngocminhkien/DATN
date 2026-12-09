import os
from pathlib import Path
import numpy as np
import pandas as pd

def get_vietnam_sku_catalog() -> pd.DataFrame:
    sku_records = [
        (1, "SKU-DRY-001", "Mì Hảo Hảo Tôm Chua Cay 75g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-MSN", 4500, 0.20, 3.0, 0.8),
        (2, "SKU-DRY-002", "Mì Omachi Xốt Bò Hầm 80g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-MSN", 8500, 0.20, 3.0, 0.8),
        (3, "SKU-DRY-003", "Phở Đệ Nhất Bò Gói 68g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-MSN", 9000, 0.20, 3.0, 0.8),
        (4, "SKU-DRY-004", "Hạt nêm Knorr Thịt Thăn Xương Ống 900g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-UNILEVER", 82000, 0.20, 4.0, 1.0),
        (5, "SKU-DRY-005", "Hạt nêm Aji-ngon Heo Gói 400g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-MSN", 38000, 0.20, 3.0, 0.8),
        (6, "SKU-DRY-006", "Nước mắm Nam Ngư Đệ Nhị Chai 900ml", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 32000, 0.20, 3.0, 0.8),
        (7, "SKU-DRY-007", "Nước mắm Chin-Su Cá Hồi Chai 500ml", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 48000, 0.20, 3.0, 0.8),
        (8, "SKU-DRY-008", "Nước tương Maggi Đậm Đặc Chai 700ml", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 28000, 0.20, 3.0, 0.8),
        (9, "SKU-DRY-009", "Dầu ăn Neptune Gold Chai 1L", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-WILMAR", 58000, 0.20, 5.0, 1.2),
        (10, "SKU-DRY-010", "Dầu thực vật Simply Đậu Nành Chai 1L", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-WILMAR", 56000, 0.20, 5.0, 1.2),
        (11, "SKU-DRY-011", "Dầu hào Maggi Đậm Đà Chai 350g", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 24000, 0.20, 3.0, 0.8),
        (12, "SKU-DRY-012", "Tương ớt Chin-Su Chai 250g", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 16000, 0.20, 3.0, 0.8),
        (13, "SKU-DRY-013", "Tương cà Cholimex Chai 330g", "CAT-DRY", "Thực phẩm khô", "Chai", "SUP-MSN", 15000, 0.20, 3.0, 0.8),
        (14, "SKU-DRY-014", "Muối I-ốt Bạc Liêu Gói 500g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-WILMAR", 6500, 0.20, 5.0, 1.2),
        (15, "SKU-DRY-015", "Đường tinh luyện Biên Hòa Daily Gói 1kg", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-WILMAR", 29000, 0.20, 5.0, 1.2),
        (16, "SKU-DRY-016", "Bột ngọt Vedan Gói 454g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-WILMAR", 36000, 0.20, 5.0, 1.2),
        (17, "SKU-DRY-017", "Gạo Thơm ST25 Ông Cua Túi 5kg", "CAT-DRY", "Thực phẩm khô", "Túi", "SUP-WILMAR", 195000, 0.20, 5.0, 1.2),
        (18, "SKU-DRY-018", "Gạo Lài Miên Thơm Dẻo Túi 5kg", "CAT-DRY", "Thực phẩm khô", "Túi", "SUP-WILMAR", 135000, 0.20, 5.0, 1.2),
        (19, "SKU-DRY-019", "Miến dong cao cấp Minh Dương Gói 500g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-WILMAR", 45000, 0.20, 5.0, 1.2),
        (20, "SKU-DRY-020", "Bún tươi sấy khô Sa Đéc Gói 500g", "CAT-DRY", "Thực phẩm khô", "Gói", "SUP-WILMAR", 26000, 0.20, 5.0, 1.2),
        (21, "SKU-BEV-001", "Sữa tươi tiệt trùng Vinamilk 100% Lốc 4x180ml", "CAT-BEV", "Đồ uống", "Lốc", "SUP-VNM", 35000, 0.22, 2.0, 0.5),
        (22, "SKU-BEV-002", "Sữa tươi TH true MILK Ít đường Lốc 4x180ml", "CAT-BEV", "Đồ uống", "Lốc", "SUP-VNM", 38000, 0.22, 2.0, 0.5),
        (23, "SKU-BEV-003", "Sữa chua uống Yomost Vị Cam Lốc 4x170ml", "CAT-BEV", "Đồ uống", "Lốc", "SUP-VNM", 32000, 0.22, 2.0, 0.5),
        (24, "SKU-BEV-004", "Sữa đặc Ông Thọ Chữ Đỏ Lon 380g", "CAT-BEV", "Đồ uống", "Lon", "SUP-VNM", 26000, 0.22, 2.0, 0.5),
        (25, "SKU-BEV-005", "Nước ngọt Coca-Cola Chai 1.5L", "CAT-BEV", "Đồ uống", "Chai", "SUP-SUNTORY", 22000, 0.25, 3.5, 0.8),
        (26, "SKU-BEV-006", "Nước ngọt Pepsi Không Calo Lon 320ml", "CAT-BEV", "Đồ uống", "Lon", "SUP-SUNTORY", 11000, 0.25, 3.5, 0.8),
        (27, "SKU-BEV-007", "Nước tăng lực Red Bull Lon 250ml", "CAT-BEV", "Đồ uống", "Lon", "SUP-SUNTORY", 14500, 0.23, 3.5, 0.8),
        (28, "SKU-BEV-008", "Nước khoáng thiên nhiên La Vie Chai 500ml", "CAT-BEV", "Đồ uống", "Chai", "SUP-SUNTORY", 6500, 0.26, 3.5, 0.8),
        (29, "SKU-BEV-009", "Nước tinh khiết Aquafina Chai 500ml", "CAT-BEV", "Đồ uống", "Chai", "SUP-SUNTORY", 6000, 0.25, 3.5, 0.8),
        (30, "SKU-BEV-010", "Trà xanh Không Độ Chai 455ml", "CAT-BEV", "Đồ uống", "Chai", "SUP-SUNTORY", 10500, 0.25, 3.5, 0.8),
        (31, "SKU-BEV-011", "Trà Ô Long TEA+ Plus Chai 455ml", "CAT-BEV", "Đồ uống", "Chai", "SUP-SUNTORY", 11500, 0.25, 3.5, 0.8),
        (32, "SKU-BEV-012", "Cà phê hòa tan G7 3in1 Hộp 18 gói", "CAT-BEV", "Đồ uống", "Hộp", "SUP-MSN", 58000, 0.25, 3.0, 0.8),
        (33, "SKU-BEV-013", "Cà phê Highlands Coffee Đen Đá Lon 185ml", "CAT-BEV", "Đồ uống", "Lon", "SUP-MSN", 15000, 0.25, 3.0, 0.8),
        (34, "SKU-BEV-014", "Bia Tiger Sleek Lon 330ml", "CAT-BEV", "Đồ uống", "Lon", "SUP-SUNTORY", 18500, 0.19, 3.5, 0.8),
        (35, "SKU-BEV-015", "Bia Heineken Silver Lon 330ml", "CAT-BEV", "Đồ uống", "Lon", "SUP-SUNTORY", 21500, 0.18, 3.5, 0.8),
        (36, "SKU-HPC-001", "Nước giặt OMO Matic Cửa Trên Túi 3.6kg", "CAT-HPC", "Hóa mỹ phẩm", "Túi", "SUP-UNILEVER", 198000, 0.28, 4.0, 1.0),
        (37, "SKU-HPC-002", "Nước giặt Ariel Khử Mùi Ẩm Mốc Túi 3.2kg", "CAT-HPC", "Hóa mỹ phẩm", "Túi", "SUP-UNILEVER", 192000, 0.28, 4.0, 1.0),
        (38, "SKU-HPC-003", "Nước xả vải Comfort Tinh Dầu Thơm Túi 3.2L", "CAT-HPC", "Hóa mỹ phẩm", "Túi", "SUP-UNILEVER", 185000, 0.28, 4.0, 1.0),
        (39, "SKU-HPC-004", "Nước rửa chén Sunlight Chanh Chai 750g", "CAT-HPC", "Hóa mỹ phẩm", "Chai", "SUP-UNILEVER", 31000, 0.28, 4.0, 1.0),
        (40, "SKU-HPC-005", "Nước lau sàn Sunlight Tinh Dầu Quế Can 3.6kg", "CAT-HPC", "Hóa mỹ phẩm", "Can", "SUP-UNILEVER", 98000, 0.28, 4.0, 1.0),
        (41, "SKU-HPC-006", "Nước tẩy bồn cầu Vim Diệt Khuẩn Chai 880ml", "CAT-HPC", "Hóa mỹ phẩm", "Chai", "SUP-UNILEVER", 39000, 0.28, 4.0, 1.0),
        (42, "SKU-HPC-007", "Xà bông cục Lifebuoy Vượt Trội 90g", "CAT-HPC", "Hóa mỹ phẩm", "Cục", "SUP-UNILEVER", 14500, 0.28, 4.0, 1.0),
        (43, "SKU-HPC-008", "Sữa tắm Lifebuoy Chăm Sóc Da Chai 850g", "CAT-HPC", "Hóa mỹ phẩm", "Chai", "SUP-UNILEVER", 185000, 0.28, 4.0, 1.0),
        (44, "SKU-HPC-009", "Dầu gội Clear Men Bạc Hà Mát Lạnh Chai 630g", "CAT-HPC", "Hóa mỹ phẩm", "Chai", "SUP-UNILEVER", 195000, 0.28, 4.0, 1.0),
        (45, "SKU-HPC-010", "Dầu gội Sunsilk Óng Mượt Rạng Ngời Chai 650g", "CAT-HPC", "Hóa mỹ phẩm", "Chai", "SUP-UNILEVER", 165000, 0.28, 4.0, 1.0),
        (46, "SKU-HPC-011", "Kem đánh răng P/S Bảo Vệ 123 Tuýp 230g", "CAT-HPC", "Hóa mỹ phẩm", "Tuýp", "SUP-UNILEVER", 39000, 0.28, 4.0, 1.0),
        (47, "SKU-HPC-012", "Kem đánh răng Colgate Total Tuýp 150g", "CAT-HPC", "Hóa mỹ phẩm", "Tuýp", "SUP-UNILEVER", 45000, 0.28, 4.0, 1.0),
        (48, "SKU-HPC-013", "Bàn chải Colgate Slim Soft Lông Siêu Mềm", "CAT-HPC", "Hóa mỹ phẩm", "Cây", "SUP-UNILEVER", 32000, 0.28, 4.0, 1.0),
        (49, "SKU-HPC-014", "Giấy vệ sinh Pulppy 3 lớp Lốc 10 cuộn", "CAT-HPC", "Hóa mỹ phẩm", "Lốc", "SUP-UNILEVER", 88000, 0.28, 4.0, 1.0),
        (50, "SKU-HPC-015", "Khăn ướt Caryn Kháng Khuẩn Gói 100 miếng", "CAT-HPC", "Hóa mỹ phẩm", "Gói", "SUP-UNILEVER", 42000, 0.28, 4.0, 1.0),
    ]
    catalog_df = pd.DataFrame(
        sku_records,
        columns=[
            "item",
            "sku_id",
            "product_name",
            "category_id",
            "category_name",
            "unit_name",
            "supplier_id",
            "selling_price_val",
            "gross_margin_pct",
            "lead_time_mean",
            "lead_time_std"
        ]
    )
    return catalog_df

def apply_day_preserving_time_shift(df: pd.DataFrame, days_shift: int = 4018) -> pd.DataFrame:
    if days_shift % 7 != 0:
        raise ValueError("Time shift must be a multiple of 7 to preserve weekday alignment.")
    shifted = df.copy()
    shifted["date"] = pd.to_datetime(shifted["date"]) + pd.Timedelta(days=days_shift)
    return shifted

def enrich_dataset(clean_df: pd.DataFrame, days_shift: int = 4018) -> pd.DataFrame:
    shifted_df = apply_day_preserving_time_shift(clean_df, days_shift=days_shift)
    catalog = get_vietnam_sku_catalog()
    
    enriched = shifted_df.merge(catalog, on="item", how="left")
    
    enriched["store_id"] = enriched["store"].apply(lambda s: f"STORE-HCM-{s:02d}")
    enriched["Selling_Price"] = enriched["selling_price_val"].astype(int)
    
    wholesale_cost = (enriched["Selling_Price"] * (1.0 - enriched["gross_margin_pct"])).round(-2).astype(int)
    safe_cost = np.where(wholesale_cost >= enriched["Selling_Price"], (enriched["Selling_Price"] * 0.75).round(-2).astype(int), wholesale_cost)
    enriched["Unit_Cost"] = np.where(safe_cost <= 0, 100, safe_cost)
    
    sampled_lead_time = np.random.normal(loc=enriched["lead_time_mean"].to_numpy(), scale=enriched["lead_time_std"].to_numpy())
    enriched["Supplier_Lead_Time_Days"] = np.clip(np.round(sampled_lead_time, 1), 1.0, None)
    
    mean_daily_sales = enriched.groupby(["store", "item"])["sales"].transform("mean")
    days_of_supply = np.random.uniform(5.0, 18.0, size=len(enriched))
    stock_noise = np.random.normal(0.0, 3.0, size=len(enriched))
    enriched["Current_Stock"] = np.clip(np.round(mean_daily_sales * days_of_supply + stock_noise), 0, None).astype(int)
    
    enriched["quantity_sold"] = enriched["sales"]
    enriched["revenue_vnd"] = enriched["sales"] * enriched["Selling_Price"]
    enriched["cogs_vnd"] = enriched["sales"] * enriched["Unit_Cost"]
    enriched["gross_profit_vnd"] = enriched["revenue_vnd"] - enriched["cogs_vnd"]
    
    enriched["selling_price"] = enriched["Selling_Price"]
    enriched["unit_cost"] = enriched["Unit_Cost"]
    enriched["supplier_lead_time_days"] = enriched["Supplier_Lead_Time_Days"]
    enriched["current_stock"] = enriched["Current_Stock"]
    enriched["transaction_date"] = enriched["date"]
    
    column_order = [
        "date",
        "transaction_date",
        "store_id",
        "store",
        "sku_id",
        "item",
        "category_id",
        "category_name",
        "product_name",
        "unit_name",
        "supplier_id",
        "sales",
        "quantity_sold",
        "Unit_Cost",
        "Selling_Price",
        "unit_cost",
        "selling_price",
        "Supplier_Lead_Time_Days",
        "supplier_lead_time_days",
        "Current_Stock",
        "current_stock",
        "revenue_vnd",
        "cogs_vnd",
        "gross_profit_vnd"
    ]
    return enriched[column_order]

def save_processed_parquet(df: pd.DataFrame, output_path: str = "data/processed/daily_sales_enriched.parquet") -> None:
    output_dir = os.path.dirname(output_path)
    if output_dir:
        os.makedirs(output_dir, exist_ok=True)
    df.to_parquet(output_path, engine="pyarrow", compression="snappy", index=False)

def run_enrich_and_localize(
    clean_df: pd.DataFrame,
    output_path: str = "data/processed/daily_sales_enriched.parquet",
    days_shift: int = 4018
) -> pd.DataFrame:
    enriched_df = enrich_dataset(clean_df, days_shift=days_shift)
    save_processed_parquet(enriched_df, output_path=output_path)
    
    print("=== ENRICHED DATASET HEAD (5) ===")
    print(enriched_df.head(5))
    print("\n=== ENRICHED DATASET DESCRIBE ===")
    print(enriched_df[["Selling_Price", "Unit_Cost", "Supplier_Lead_Time_Days", "Current_Stock", "sales"]].describe())
    return enriched_df
