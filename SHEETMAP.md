# SHEETMAP — BẢN ĐỒ CẤU TRÚC BẢNG DỮ LIỆU, TỆP CSV/PARQUET & ÁNH XẠ SCHEMA

Dự án: **Hệ thống Dự báo Nhu cầu Hàng hóa & Tối ưu hóa Kế hoạch Đặt hàng lại (Demand Forecasting & Inventory Replenishment System)**

Tài liệu này định nghĩa cấu trúc chi tiết của toàn bộ **10 Bảng dữ liệu (Data Sheets / Tables)** xuyên suốt từ tập dữ liệu thô đầu vào (`data/raw/`) đến các bảng đã làm giàu Việt hóa (`data/processed/`), bảng kết quả Học máy và bảng Kế hoạch Đặt hàng ERP.

---

## 1. Sơ đồ Luồng Ánh xạ Giữa các Sheet (Data Lineage & Sheet Mapping)

```mermaid
flowchart LR
    subgraph RAW["TẦNG 1: RAW SHEETS (data/raw/)"]
        R1["Sheet 0: kaggle_store_item_raw.csv<br/>(date, store, item, sales)"]
    end

    subgraph MASTER["TẦNG 2: MASTER & ENRICHED ERP SHEETS (data/processed/)"]
        M1["Sheet 1: stores_catalog.csv<br/>(3 Cửa hàng/Siêu thị TP.HCM)"]
        M2["Sheet 2: suppliers_catalog.csv<br/>(6 Nhà cung cấp & Lead Time)"]
        M3["Sheet 3: products_master.csv<br/>(60 SKU Việt hóa, Giá vốn, Giá bán, MOQ, Pack)"]
        M4["Sheet 4: vietnam_holidays_calendar.csv<br/>(Lịch Tết Âm, Lễ Dương, Payday 2024-2026)"]
        M5["Sheet 5: daily_sales_enriched.parquet/.csv<br/>(Giao dịch 2024-2026, Khuyến mãi, Tồn kho, Stock-out)"]
        M6["Sheet 6: inventory_snapshot_current.csv<br/>(Tồn kho On-Hand, On-Order tại mốc hiện tại)"]
    end

    subgraph AI_ERP["TẦNG 3: AI FORECAST & REPLENISHMENT SHEETS (Database / Export)"]
        A1["Sheet 7: abc_xyz_classification.csv<br/>(Phân hạng ABC, XYZ, CV, Service Level Z)"]
        A2["Sheet 8: forecast_results_detail.csv<br/>(Dự báo P10, P50, P90, HITL Override, FVA)"]
        A3["Sheet 9: replenishment_plan_rop.csv<br/>(SS, ROP, Order-Up-To S, ROQ, Cảnh báo)"]
        A4["Sheet 10: purchase_requisitions.csv<br/>(Phiếu đề xuất đặt hàng theo Nhà cung cấp)"]
    end

    R1 --> M1 & M2 & M3 & M5
    M4 --> M5
    M3 & M5 --> M6
    M3 & M5 --> A1
    A1 & M5 --> A2
    A1 & A2 & M6 --> A3
    A3 & M2 --> A4
```

---

## 2. Đặc tả Cấu trúc Cột Chi tiết Từng Sheet (Column-Level Schema Dictionary)

### Sheet 0: `kaggle_store_item_raw.csv` (Tệp gốc quốc tế)
- **Vị trí**: `data/raw/train.csv`
- **Quy mô gốc**: $913.000$ dòng ($10$ stores $\times 50$ items $\times 1.826$ ngày từ `2013-01-01` đến `2017-12-31`).

| Tên cột | Kiểu dữ liệu | Ý nghĩa | Quy tắc chuyển đổi sang Hệ thống Việt Nam |
| :--- | :--- | :--- | :--- |
| `date` | `DATE` | Ngày giao dịch gốc (`2013`–`2017`) | Lọc cửa sổ $1.035$ ngày và dịch chuyển $\Delta t \equiv 0 \pmod 7$ về `2024-01-01` $\to$ `2026-10-31`. |
| `store` | `INT` (`1..10`) | Mã cửa hàng gốc | Lọc $3$ cửa hàng đại diện (`1, 2, 3`) và mở rộng tổ hợp lên $60$ SKU/cửa hàng. |
| `item` | `INT` (`1..50`) | Mã mặt hàng gốc | Ánh xạ sang $60$ mã SKU siêu thị Việt Nam thuộc $4$ ngành hàng. |
| `sales` | `INT` | Số lượng bán trong ngày | Điều biến thêm hiệu ứng Tết Nguyên Đán, Khuyến mãi và mô phỏng Cắt ngọn tồn kho (Stock-out). |

---

### Sheet 1: `stores_catalog.csv` (Danh mục Kho / Cửa hàng bán lẻ)
- **Vị trí**: `data/processed/stores_catalog.csv` ($3$ dòng).

| Tên cột | Kiểu | Ràng buộc | Mô tả & Giá trị mẫu |
| :--- | :--- | :--- | :--- |
| `store_id` | `VARCHAR(20)` | `PK` | Mã định danh cửa hàng (`STORE-HCM-Q1`, `STORE-HCM-Q7`, `STORE-HCM-TD`). |
| `source_store_num` | `INT` | `NOT NULL` | Mã cửa hàng tương ứng trong tập dữ liệu gốc (`1`, `2`, `3`). |
| `store_name` | `VARCHAR(100)` | `NOT NULL` | Tên hiển thị (`Siêu thị Trung tâm Quận 1`, `Đại siêu thị Quận 7`, `Siêu thị Thủ Đức`). |
| `store_tier` | `VARCHAR(20)` | `NOT NULL` | Phân hạng quy mô (`FLAGSHIP`, `HYPERMARKET`, `URBAN_SUPERMARKET`). |
| `demand_scale_factor` | `FLOAT` | `> 0` | Hệ số quy mô sức mua của cửa hàng ($1.15, 1.30, 0.90$). |
| `weekend_boost_multiplier` | `FLOAT` | `>= 1.0` | Hệ số tăng vọt cuối tuần Thứ 7 & CN ($1.10, 1.35, 1.20$). |

---

### Sheet 2: `suppliers_catalog.csv` (Danh mục Nhà cung cấp & Tham số Giao hàng)
- **Vị trí**: `data/processed/suppliers_catalog.csv` ($6$ dòng).

| Tên cột | Kiểu | Ràng buộc | Mô tả & Công thức |
| :--- | :--- | :--- | :--- |
| `supplier_id` | `VARCHAR(20)` | `PK` | Mã NCC (`SUP-VNM`, `SUP-MSN`, `SUP-SUNTORY`, `SUP-UNILEVER`, `SUP-WILMAR`, `SUP-KINHDO`). |
| `supplier_name` | `VARCHAR(120)` | `NOT NULL` | Tên nhà cung cấp thực tế tại Việt Nam. |
| `lead_time_mean_days` | `FLOAT` | `>= 1.0` | Thời gian giao hàng trung bình $\mu_L$ (từ $2.0$ đến $7.0$ ngày). |
| `lead_time_std_days` | `FLOAT` | `>= 0.2` | Độ lệch chuẩn thời gian giao hàng $\sigma_L$ (từ $0.4$ đến $1.8$ ngày) dùng tính $\sigma_{DDLT}$. |
| `review_period_days` | `INT` | `>= 1` | Chu kỳ rà soát đặt hàng định kỳ $R$ ($3$ hoặc $7$ ngày). |
| `reliability_score` | `FLOAT` | `0.0..1.0` | Điểm tin cậy giao hàng đúng hạn (OTIF — On-Time In-Full, $0.88 \to 0.98$). |

---

### Sheet 3: `products_master.csv` (Danh mục 60 SKU Việt hóa & Thuộc tính ERP)
- **Vị trí**: `data/processed/products_master.csv` ($60$ dòng).

| Tên cột | Kiểu | Ràng buộc | Mô tả & Công thức sinh dữ liệu |
| :--- | :--- | :--- | :--- |
| `sku_id` | `VARCHAR(20)` | `PK` | Mã SKU chuẩn ERP (VD: `SKU-BEV-001` $\to$ `SKU-SEA-060`). |
| `product_name` | `VARCHAR(150)` | `NOT NULL` | Tên sản phẩm tiếng Việt kèm quy cách lẻ (VD: `Sữa tươi tiệt trùng Vinamilk 100% Lốc 4x180ml`). |
| `category_id` | `VARCHAR(20)` | `INDEX` | Mã ngành hàng (`CAT-BEV`, `CAT-DRY`, `CAT-HPC`, `CAT-SEA`). |
| `category_name` | `VARCHAR(80)` | `NOT NULL` | Tên ngành hàng tiếng Việt. |
| `supplier_id` | `VARCHAR(20)` | `FK` | Khóa ngoại nối sang `suppliers_catalog.supplier_id`. |
| `unit_name` | `VARCHAR(20)` | `NOT NULL` | Đơn vị tính bán lẻ (`Lốc`, `Chai`, `Túi`, `Hộp`, `Thùng`). |
| `selling_price_vnd` | `INT` | `> 0` | Giá bán niêm yết $P_i$ (VNĐ, làm tròn đến hàng trăm đồng: $8.500\text{đ} \to 450.000\text{đ}$). |
| `gross_margin_pct` | `FLOAT` | `0.10..0.45` | Biên lợi nhuận gộp mục tiêu $GM_i$ theo đặc thù ngành hàng. |
| `unit_cost_vnd` | `INT` | `< selling_price` | Giá vốn nhập hàng: $C_i = \text{round}(P_i \times (1 - GM_i), -2)$. |
| `holding_cost_annual_pct` | `FLOAT` | `0.15..0.30` | Tỷ lệ chi phí lưu kho năm (mặc định $20\%$/năm). |
| `case_pack_size` | `INT` | `>= 1` | Quy cách đóng thùng $M_i$ của NCC ($6, 10, 12, 24, 30, 48$ đơn vị/thùng). |
| `min_order_qty` | `INT` | `>= case_pack_size` | Số lượng đặt hàng tối thiểu $\text{MOQ}_i$ (bội số của `case_pack_size`). |
| `price_elasticity` | `FLOAT` | `-2.8..-1.1` | Hệ số co giãn cầu theo giá $\epsilon_i$ (dùng sinh hiệu ứng khuyến mãi). |
| `shelf_life_days` | `INT` | `>= 30` | Hạn sử dụng sản phẩm ($60, 180, 365, 730$ ngày). |

---

### Sheet 4: `vietnam_holidays_calendar.csv` (Lịch Sự kiện & Lễ Tết Việt Nam 2024–2026)
- **Vị trí**: `data/processed/vietnam_holidays_calendar.csv` ($1.035$ dòng ứng với từng ngày từ `2024-01-01` đến `2026-10-31`).

| Tên cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `calendar_date` | `DATE (PK)` | Ngày dương lịch (`2024-01-01` $\to$ `2026-10-31`). |
| `day_of_week` | `INT (0..6)` | Thứ trong tuần (`0 = Thứ Hai` $\dots$ `6 = Chủ Nhật`). |
| `is_weekend` | `BOOL` | `True` nếu là Thứ Bảy hoặc Chủ Nhật. |
| `is_payday_window` | `BOOL` | `True` nếu ngày trong tháng $\in [5..10]$ hoặc $[25..31]$. |
| `days_to_lunar_tet` | `INT` | Số ngày đếm ngược tới Mùng 1 Tết Nguyên Đán gần nhất ($\in [-30, +15]$, ngoài vùng gán `999`). |
| `holiday_code` | `VARCHAR(40)` | `NONE`, `PRE_TET_RUSH`, `LUNAR_TET_CLOSED`, `VU_LAN_FESTIVAL`, `MID_AUTUMN`, `LIBERATION_LABOR_DAY`, `NATIONAL_DAY`, `NEW_YEAR`. |
| `demand_shock_bev` | `FLOAT` | Hệ số nhân cầu ngành Đồ uống & Sữa vào ngày đó. |
| `demand_shock_dry` | `FLOAT` | Hệ số nhân cầu ngành Thực phẩm khô & Gia vị. |
| `demand_shock_hpc` | `FLOAT` | Hệ số nhân cầu ngành Hóa mỹ phẩm. |
| `demand_shock_sea` | `FLOAT` | Hệ số nhân cầu ngành Bánh kẹo & Hàng thời vụ. |

---

### Sheet 5: `daily_sales_enriched.csv` / `.parquet` (Sổ cái Giao dịch & Tồn kho Theo Ngày)
- **Vị trí**: `data/processed/daily_sales_enriched.parquet` (và bản `.csv`).
- **Quy mô**: $3 \text{ stores} \times 60 \text{ SKUs} \times 1.035 \text{ ngày} = \mathbf{186.300 \text{ dòng}}$ (Dung lượng chỉ $\sim 4.5\text{ MB}$ dạng Parquet hoặc $\sim 18\text{ MB}$ dạng CSV — chạy cực nhanh dưới $1.5$ giây trên RAM 8GB/16GB).

| Tên cột | Kiểu | Mô tả & Công thức Nghiệp vụ |
| :--- | :--- | :--- |
| `transaction_date` | `DATE (PK)` | Ngày giao dịch đã dịch chuyển (`2024-01-01` $\to$ `2026-10-31`). |
| `store_id` | `VARCHAR(20) (PK)` | Mã cửa hàng (`STORE-HCM-Q1`, `STORE-HCM-Q7`, `STORE-HCM-TD`). |
| `sku_id` | `VARCHAR(20) (PK)` | Mã sản phẩm (`SKU-BEV-001` $\dots$ `SKU-SEA-060`). |
| `is_promo` | `BOOL` | Cờ khuyến mãi trong ngày (`True` / `False`). |
| `discount_pct` | `FLOAT` | Tỷ lệ giảm giá ($0.0, 0.10, 0.15, 0.20, 0.25$). |
| `effective_selling_price` | `INT` | Giá bán thực tế sau giảm giá: $P_{i,t} = \text{round}(P_i \times (1 - \text{discount\_pct}_{i,t}), -2)$. |
| `unit_cost_vnd` | `INT` | Giá vốn đơn vị tại thời điểm bán $C_i$. |
| `opening_stock` | `INT` | Tồn kho đầu ngày $I_{i,t}^{\text{avail}}$ (sau khi cộng hàng nhập kho buổi sáng). |
| `received_qty` | `INT` | Số lượng hàng NCC giao đến kho vào sáng ngày $t$. |
| `true_demand` | `INT` | Nhu cầu thực tế phát sinh của khách hàng $D_{i,t}^{\text{true}}$ (ẩn trong thực tế, dùng làm Ground Truth đánh giá học thuật). |
| `quantity_sold` | `INT` | Số lượng bán thực tế qua máy POS: $y_{i,t} = \min(\text{opening\_stock}, \text{true\_demand})$. |
| `closing_stock` | `INT` | Tồn kho cuối ngày: $I_{i,t}^{\text{end}} = \text{opening\_stock} - \text{quantity\_sold}$. |
| `is_stockout` | `BOOL` | Cờ đứt hàng: `True` khi $\text{true\_demand} > \text{opening\_stock}$ (hoặc $\text{closing\_stock} == 0$). |
| `lost_sales_qty` | `INT` | Lượng cầu bị mất do đứt hàng: $\max(0, \text{true\_demand} - \text{opening\_stock})$. |
| `uncensored_demand` | `FLOAT` | Nhu cầu khôi phục bằng thuật toán Imputation từ `quantity_sold` và `is_stockout` (Đầu vào cho mô hình AI). |
| `revenue_vnd` | `BIGINT` | Doanh thu thực nhận trong ngày: $\text{quantity\_sold} \times \text{effective\_selling\_price}$. |
| `gross_profit_vnd` | `BIGINT` | Lợi nhuận gộp trong ngày: $\text{quantity\_sold} \times (\text{effective\_selling\_price} - \text{unit\_cost\_vnd})$. |

---

### Sheet 6: `inventory_snapshot_current.csv` (Trạng thái Tồn kho Hiện tại tại Ngày Chốt `2026-10-31`)
- **Vị trí**: `data/processed/inventory_snapshot_current.csv` ($3 \times 60 = 180$ dòng).

| Tên cột | Kiểu | Mô tả |
| :--- | :--- | :--- |
| `snapshot_date` | `DATE` | Ngày chốt số liệu hiện tại (`2026-10-31`). |
| `store_id` | `VARCHAR(20)` | Mã cửa hàng. |
| `sku_id` | `VARCHAR(20)` | Mã SKU. |
| `on_hand_qty` | `INT` | Tồn kho vật lý đang nằm tại kệ/kho cửa hàng (bằng `closing_stock` ngày `2026-10-31`). |
| `on_order_qty` | `INT` | Số lượng hàng đã đặt NCC đang trên đường vận chuyển chưa tới kho. |
| `reserved_qty` | `INT` | Số lượng hàng đã giữ cho đơn đặt trước / khách sỉ. |
| `inventory_position` | `INT` | Vị thế tồn kho khả dụng: $IP = \text{on\_hand\_qty} + \text{on\_order\_qty} - \text{reserved\_qty}$. |
| `expected_receipt_date` | `DATE NULL` | Ngày dự kiến lô hàng `on_order_qty` cập bến. |

---

### Sheet 7 $\to$ Sheet 10 (Tầng AI Forecasting & Replenishment — Sinh ra ở Quy trình 2 & 3)
- **Sheet 7 (`abc_xyz_classification.csv`)**: `store_id, sku_id, total_revenue_90d, revenue_share_pct, cumulative_revenue_pct, abc_class, mean_daily_demand, std_daily_demand, cv_value, xyz_class, combined_matrix_class, target_service_level, z_score`.
- **Sheet 8 (`forecast_results_detail.csv`)**: `run_id, store_id, sku_id, target_date, champion_model, naive_forecast, hw_forecast, lgbm_p10, lgbm_p50, lgbm_p90, planner_override_value, consensus_forecast, override_reason_code`.
- **Sheet 9 (`replenishment_plan_rop.csv`)**: `store_id, sku_id, abc_xyz_class, rmse_error, lead_time_mean, lead_time_std, sigma_ddlt, safety_stock, lead_time_demand_forecast, reorder_point_rop, order_up_to_level_s, current_ip, recommended_order_qty_roq, stock_status_alert, days_of_supply`.
- **Sheet 10 (`purchase_requisitions.csv`)**: `requisition_id, store_id, supplier_id, created_at, status, total_skus, total_cases, total_order_value_vnd, approved_by`.
