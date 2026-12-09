# ARCHITECTURE.md — KIM CHỈ NAM KIẾN TRÚC & TOÁN HỌC TOÀN HỆ THỐNG

Dự án Đồ án Tốt nghiệp CNTT: **Hệ thống Dự báo Nhu cầu Hàng hóa & Tối ưu hóa Kế hoạch Đặt hàng lại (Demand Forecasting & Inventory Replenishment System)**
Tài liệu liên kết: [AGENTS.md](./AGENTS.md) | [GEMINI.md](./GEMINI.md) | [SITEMAP.md](./SITEMAP.md) | [SHEETMAP.md](./SHEETMAP.md) | [FEATURE_MAP.md](./FEATURE_MAP.md)

---

## 1. TỔNG QUAN ĐỊNH HƯỚNG & CÔNG NGHỆ (SYSTEM OVERVIEW & TECH STACK)

- **Tỷ trọng học thuật & thực tiễn**: 50% Khoa học Dữ liệu & Học máy Chuỗi thời gian (AI/ML Forecasting & Stochastic Inventory Optimization) — 50% Kỹ thuật Phần mềm Quản trị Doanh nghiệp (Enterprise Web App & Non-blocking Async System).
- **Quy mô vận hành chuẩn hóa trên máy cá nhân (Local/Docker)**:
  - **60 SKUs** Việt hóa thuộc **4 nhóm ngành hàng siêu thị** (`CAT-BEV`, `CAT-DRY`, `CAT-HPC`, `CAT-SEA`) từ **6 Nhà cung cấp** (`Suppliers`).
  - **3 Kho / Cửa hàng bán lẻ tại TP.HCM** (`STORE-HCM-Q1`, `STORE-HCM-Q7`, `STORE-HCM-TD`) $\implies$ **180 chuỗi thời gian độc lập**.
  - **1.035 ngày lịch sử** (`2024-01-01` đến `2026-10-31`) $\implies$ **186.300 bản ghi giao dịch & sổ cái tồn kho theo ngày**.
- **Tổ hợp Công nghệ (Tech Stack)**:
  - **Frontend**: Next.js (App Router) + React 19 + TypeScript + Tailwind CSS (Kiến trúc cô lập tuyệt đối `src/features/<domain>/{ui,model,api,index.ts}`).
  - **Core Backend & AI Engine**: Python FastAPI + Async Background Worker + Pandas / NumPy / Statsmodels (Holt-Winters ETS) / LightGBM (Point & Quantile Regression).
  - **Database & Storage**: PostgreSQL 16 (hoặc SQLite WAL + Parquet/CSV đồng bộ cho chế độ Local Zero-Config).

---

## 2. TÓM TẮT 5 QUY TRÌNH CỐT LÕI (CORE WORKFLOWS SPECIFICATION)

### Quy trình 1: Chuẩn bị, Làm giàu & Việt hóa Dữ liệu (Data Pipeline)
1. **Dịch chuyển thời gian bảo toàn Thứ trong tuần**:
   $$t_{\text{new}} = t_{\text{orig}} + \Delta t, \quad \Delta t \equiv 0 \pmod 7$$
2. **Tiêm hiệu ứng Lễ Tết Âm/Dương lịch Việt Nam & Khuyến mãi co giãn giá**:
   $$D_{i,t}^{\text{true}} = \text{round}\Big( D_{i,t}^{\text{shifted}} \times \text{StoreScale}_s \times \gamma_{\text{holiday}}(c, t) \times \gamma_{\text{payday}}(t) \times (1 - \text{discount}_{i,t})^{\epsilon_i} \Big)$$
3. **Mô phỏng Sổ cái Tồn kho & Khôi phục Nhu cầu Ẩn (Demand Uncensoring)**:
   - Doanh số POS bị cắt ngọn bởi tồn kho: $y_{i,t} = \min(I_{i,t}^{\text{avail}}, D_{i,t}^{\text{true}})$, cờ đứt hàng $\text{is\_stockout}_{i,t} = \mathbb{I}(D_{i,t}^{\text{true}} > I_{i,t}^{\text{avail}})$.
   - Khôi phục nhu cầu bị che khuất từ trung vị 4 ngày cùng Thứ gần nhất không bị đứt hàng nhân hệ số khuyến mãi.

---

### Quy trình 2: Phân loại Ma trận ABC-XYZ & Pipeline Học máy 3 Tầng
1. **Ma trận 9 ô ABC-XYZ (Chỉ tính trên tập lịch sử $\le t_0$)**:
   - **ABC (Pareto Doanh thu)**: Hạng `A` ($\le 80\%$), Hạng `B` ($80\% - 95\%$), Hạng `C` ($> 95\%$).
   - **XYZ (Hệ số biến thiên $CV = \sigma / \mu$ trên `uncensored_demand`)**: Hạng `X` ($CV \le 0.50$), Hạng `Y` ($0.50 < CV \le 1.00$), Hạng `Z` ($CV > 1.00$).
2. **28 Đặc trưng Chống Rò Rỉ Dữ Liệu (Zero Data Leakage Feature Store)**:
   - *Biến nội sinh quá khứ (dịch lùi qua mốc cắt $t_0$)*: `lag_7`, `lag_14`, `lag_21`, `lag_28`, `lag_364`, `diff_lag_14_28`, `rolling_mean_{7,14,28,90}`, `rolling_std_{14,28}`, `rolling_max_28`, `ewma_alpha_03`, `trend_momentum_ratio`, `historical_stockout_rate_28`.
   - *Biến chu kỳ lượng giác & Ngoại sinh biết trước*: `dow_sin/cos`, `dom_sin/cos`, `woy_sin/cos`, `is_weekend`, `is_payday_window`, `tet_countdown_intensity`, `is_major_lunar_solar_holiday`, `is_promo`, `discount_pct`, `promo_weekend_interaction`.
3. **Walk-Forward Validation & Đối sánh 3 Tầng Mô hình ($H = 14$ ngày)**:
   - 4 Folds Sliding Window ($W_{\text{train}} = 730$ ngày, bước trượt $14$ ngày) + 1 Tập Out-of-Time Final Test.
   - **Tier 1 (Baseline)**: Seasonal Moving Average 4 tuần cùng thứ (`SMA-4W`).
   - **Tier 2 (Statistical)**: Holt-Winters Damped Trend Exponential Smoothing (`ETS`).
   - **Tier 3 (Machine Learning)**: Global LightGBM đa chuỗi xuất đồng thời dự báo điểm $\hat{y}^{(P50)}$ và khoảng tin cậy $80\%$ $[\hat{y}^{(P10)}, \hat{y}^{(P90)}]$.
   - **Đo lường & Chọn Champion Model**: Chọn mô hình có $\text{WMAPE}_{\text{val}}$ thấp nhất cho từng `(location_id, sku_id)`, đồng thời theo dõi $\text{Forecast Bias (\%)}$, $\text{MAE}$ và $\sigma_e = \text{RMSE}_{\text{val}}$.

---

### Quy trình 3: Tối ưu Hóa Đặt hàng lại (Stochastic Replenishment) & HITL Consensus
1. **Công thức Tồn kho An toàn ($SS$), Điểm đặt hàng lại ($ROP$) & Đề xuất đặt hàng ($ROQ$)**:
   $$\sigma_{DDLT} = \sqrt{\mu_L \cdot \sigma_e^2 + \left(\bar{\hat{y}}_L\right)^2 \cdot \sigma_L^2}, \qquad SS = \left\lceil Z_{\alpha} \times \sigma_{DDLT} \right\rceil$$
   $$ROP = \left\lceil \sum_{k=1}^{\mu_L} \hat{y}_{t_0+k}^{\text{consensus}} + SS \right\rceil, \qquad S = \left\lceil \sum_{k=1}^{\mu_L + R} \hat{y}_{t_0+k}^{\text{consensus}} + SS \right\rceil$$
   $$IP = \text{OnHand} + \text{OnOrder} - \text{Reserved}$$
   $$ROQ = \begin{cases} 0, & \text{nếu } IP > ROP \\ \min\left(\left\lceil \frac{\max(\text{MOQ}, \, S - IP)}{M} \right\rceil \times M, \; Q_{\max}^{\text{shelf\_life}}\right), & \text{nếu } IP \le ROP \end{cases}$$
2. **Human-in-the-Loop (HITL) & Chỉ số Forecast Value Added (FVA)**:
   - Cho phép Demand Planner chỉnh sửa dự báo kèm `ReasonCode` bắt buộc và tái tính toán tức thời $ROP, S, ROQ$.
   - Đo lường giá trị gia tăng của con người: $\text{FVA}_{\text{abs}} = \text{WMAPE}_{\text{AI}} - \text{WMAPE}_{\text{Consensus}}$.
3. **Giao thức Cold-Start SKU ($n < 30$ ngày)**:
   - Kế thừa phân vị ngành hàng $\widehat{CV}_e^{\text{peer}}$ nhân hệ số đệm $\kappa = 1.25$ và pha trộn tuyến tính Bayes theo trọng số $w_n = \frac{n}{30}$.

---

### Quy trình 4: Kiến trúc Bất đồng bộ & Cơ sở Dữ liệu
- **10 Bảng CSDL Cốt lõi**: `locations`, `suppliers`, `skus`, `daily_transactions`, `forecast_runs`, `forecast_details`, `forecast_overrides`, `inventory_policies`, `purchase_requisitions`, `purchase_requisition_items`.
- **Luồng Bất đồng bộ**: `POST /api/v1/forecasts/runs` trả về `202 Accepted` ngay lập tức; AI Worker chạy ngầm 5 bước, cập nhật tiến độ `%` và thực hiện **Atomic Transaction Promotion** khi đạt $100\%$.

---

## 3. KIẾN TRÚC THƯ MỤC CÔ LẬP TOÀN DỰ ÁN (FEATURE-ISOLATED MONOREPO)

```text
e:/DATN/Shopping demand forecast/
├── .agents/                                  # Rào chắn cứng, Hooks & Bộ kỹ năng Senior/Vibe
├── data/
│   ├── raw/                                  # Dữ liệu gốc Kaggle (Ignored by Git, giữ .gitkeep)
│   └── processed/                            # 10 Sheets CSV/Parquet & SQLite/DB (Ignored by Git)
├── rules/                                    # Quy chuẩn kiến trúc, API First, Test & Bảo mật
├── scripts/
│   ├── vibe-guard.mjs                        # Rào chắn cứng kiểm tra Zero-Comment & Feature Isolation
│   └── pipeline_runner.py                    # CLI kích hoạt nhanh Data & AI Pipeline
├── src/
│   ├── app/                                  # TẦNG SHELL & ROUTING (Chỉ lắp ghép các features)
│   │   ├── layout.tsx
│   │   ├── page.tsx                          # Route "/" -> executive-overview
│   │   ├── catalog/page.tsx                  # Route "/catalog" -> catalog-classification
│   │   ├── forecasting/page.tsx              # Route "/forecasting" -> demand-forecasting
│   │   ├── replenishment/page.tsx            # Route "/replenishment" -> inventory-replenishment
│   │   ├── requisitions/page.tsx             # Route "/requisitions" -> purchase-requisition
│   │   ├── operations/page.tsx               # Route "/operations" -> pipeline-operations
│   │   └── api/                              # Route Handlers kết nối dữ liệu & AI Engine
│   │
│   ├── features/                             # TẦNG TÍNH NĂNG CÔ LẬP TUYỆT ĐỐI (VERTICAL SLICES)
│   │   ├── data-preparation/                 # Slice 1: ETL, Time-Shifting, ERP Synthesis & Uncensoring
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   ├── catalog-classification/           # Slice 2: Danh mục SKU & Ma trận 9 ô ABC-XYZ
│   │   │   ├── ui/
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   ├── demand-forecasting/               # Slice 3: 3-Tier ML Benchmark, Fan Chart & HITL FVA
│   │   │   ├── ui/
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   ├── inventory-replenishment/          # Slice 4: Tính toán SS, ROP, S, ROQ & What-If Simulator
│   │   │   ├── ui/
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   ├── purchase-requisition/             # Slice 5: Quản lý & Phê duyệt Phiếu Đặt Hàng (PR)
│   │   │   ├── ui/
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   ├── executive-overview/               # Slice 6: Bảng điều khiển KPI Chuỗi cung ứng
│   │   │   ├── ui/
│   │   │   ├── model/
│   │   │   ├── api/
│   │   │   └── index.ts
│   │   └── pipeline-operations/              # Slice 7: Giám sát Async Jobs & Lịch sử ForecastRuns
│   │       ├── ui/
│   │       ├── model/
│   │       ├── api/
│   │       └── index.ts
│   │
│   └── shared/                               # HẠ TẦNG DÙNG CHUNG (UI Primitives, Types, Math Utils)
│       ├── components/
│       ├── types/
│       └── utils/
├── tests/                                    # Bộ kiểm thử tự động E2E & Unit Tests
├── AGENTS.md
├── GEMINI.md
├── ARCHITECTURE.md
├── SITEMAP.md
├── SHEETMAP.md
├── FEATURE_MAP.md
└── feature-map.json
```

---

## 4. LỘ TRÌNH PHÁT TRIỂN 5 SPRINTS (PHASED ROADMAP)

| Sprint | Tên Giai Đoạn | Trọng tâm Công việc | Đầu ra Chạy thử được (Runnable Deliverable) |
| :---: | :--- | :--- | :--- |
| **Sprint 1** | **Data Pipeline & Vietnam Retail Localization** | Xây dựng bộ sinh & chuyển đổi dữ liệu 60 SKUs $\times$ 3 Cửa hàng $\times$ 1.035 ngày (2024–2026), giả lập tồn kho, Stock-out & Demand Uncensoring. | Chạy lệnh CLI sinh ra trọn vẹn **Sheet 1 $\to$ Sheet 6** trong `data/processed/` kèm báo cáo kiểm định `pipeline_quality_report.json` dưới 3 giây. |
| **Sprint 2** | **ABC-XYZ Classification & 3-Tier AI Forecasting Engine** | Xây dựng module phân loại ABC-XYZ, tạo 28 Features chống rò rỉ, chạy Walk-Forward 4 Folds đối sánh SMA-4W, Holt-Winters và Global LightGBM ($P_{10}, P_{50}, P_{90}$). | Chạy lệnh AI Engine xuất ra **Sheet 7 (`abc_xyz_classification.csv`)** và **Sheet 8 (`forecast_results_detail.csv`)** kèm bảng điểm WMAPE, Bias, RMSE của 3 tầng mô hình. |
| **Sprint 3** | **Stochastic Replenishment Engine & Core API Layer** | Xây dựng động cơ tính $SS, ROP, S, ROQ$ (ràng buộc MOQ, Case Pack, Cold-start), luồng HITL Override tính FVA, và tầng API bất đồng bộ. | Xuất **Sheet 9 (`replenishment_plan_rop.csv`)**, **Sheet 10 (`purchase_requisitions.csv`)** và kiểm thử toàn bộ REST APIs trả về JSON chuẩn mực. |
| **Sprint 4** | **Interactive Web Application & HITL Studio** | Xây dựng giao diện Web 6 màn hình theo đúng `SITEMAP.md` và `feature-map.json`: Dashboard KPI, Ma trận nhiệt ABC-XYZ, Biểu đồ Fan Chart $P_{10}-P_{90}$, HITL Override & Duyệt PR. | Mở trình duyệt tương tác mượt mà trên cả 6 routes (`/`, `/catalog`, `/forecasting`, `/replenishment`, `/requisitions`, `/operations`) kèm đầy đủ phím tắt. |
| **Sprint 5** | **Verification Loop 10/10 & Thesis Defense Packaging** | Kiểm chứng thực tế qua trình duyệt (CDP), kiểm tra 0 Console/Network Error, vượt qua `vibe-guard.mjs` 100%, đóng gói và đẩy code sạch lên GitHub. | Đạt điểm tuyệt đối **10/10** trong `.agents/vibe-score.json` và đồng bộ lên GitHub Repository. |
