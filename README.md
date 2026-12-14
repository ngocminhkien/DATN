# Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng
**Đồ án Tốt nghiệp CNTT — Sales-Driven Demand Forecasting & Inventory Replenishment System**

Hệ thống phân tích dữ liệu lịch sử bán hàng để **dự báo sản lượng tiêu thụ trong tương lai**, **thống kê nhóm mặt hàng bán chạy (ABC-XYZ)** và trả lời chính xác 2 câu hỏi cốt lõi trong vận hành kho: **Khi nào cần nhập hàng ($ROP$)?** và **Nhập bao nhiêu ($ROQ$)?** — giúp doanh nghiệp tránh **đứt hàng do nhập chậm trễ** và tránh **tồn kho quá mức gây ứ đọng vốn** do nhập cảm tính.

---

## 0. Bài toán & Mục tiêu Nghiệp vụ

- **Vấn đề khi chưa có hệ thống**: Nhập hàng dựa trên cảm tính dẫn đến 2 rủi ro song hành: (1) *Nhập chậm trễ* khi cầu tăng đột biến gây **đứt hàng (Stock-out)**, mất doanh thu; (2) *Nhập quá nhiều* gây **tồn kho quá mức (Overstock)**, ứ đọng vốn và hư hỏng hàng hóa.
- **Mục tiêu hệ thống**:
  1. **Phân tích lịch sử bán hàng & thống kê mặt hàng bán chạy**: Xác định quy luật mùa vụ, xu hướng và phân loại đóng góp doanh thu/độ ổn định (`ABC-XYZ`).
  2. **Dự báo nhu cầu tương lai bằng AI**: Chuyển hóa `Data thô` $\to$ `Làm sạch & Làm giàu dữ liệu` $\to$ `Mô hình AI dự báo 3 tầng` $\to$ `Hệ thống đánh giá chuẩn hóa` (WMAPE, MAE, RMSE, Forecast Bias).
  3. **Hỗ trợ quyết định nhập hàng (Decision Support)**: Tính toán điểm đặt hàng lại (*khi nào nhập*), tồn kho an toàn và số lượng đề xuất (*nhập bao nhiêu*), kết hợp kiểm soát của người dùng (Human-in-the-Loop).

---

## 1. Tổng quan Kiến trúc Hệ thống (System Overview)

Hệ thống được thiết kế theo mô hình **Feature-Isolated Architecture (Vertical Slice)** với ranh giới tách biệt giữa tầng điều phối giao diện, API nghiệp vụ và AI Forecasting Worker chạy bất đồng bộ:

```mermaid
flowchart TB
    subgraph Client["Frontend Web Application (Next.js / React + Tailwind CSS)"]
        UI1["/ Executive Overview<br/>KPI & Cảnh báo Tồn kho"]
        UI2["/catalog Ma trận ABC-XYZ<br/>& Danh mục SKU Việt hóa"]
        UI3["/forecasting Studio Dự báo<br/>Fan Chart P10-P90 & HITL FVA"]
        UI4["/replenishment Tối ưu Tồn kho<br/>SS, ROP, ROQ & What-If"]
        UI5["/requisitions Phê duyệt Đơn<br/>Purchase Requisitions"]
    end

    subgraph Backend["Core Backend & Async AI Pipeline (Python FastAPI + Worker)"]
        API["RESTful API Layer<br/>(202 Accepted / Adaptive Polling)"]
        W1["Workflow 1: Data Preparation<br/>Time-Shift mod 7, ERP Synthesis & Uncensoring"]
        W2["Workflow 2: AI/ML Engine<br/>ABC-XYZ, 28 Features, 3-Tier Benchmark"]
        W3["Workflow 3: Replenishment Engine<br/>SS, ROP, ROQ (MOQ / Case Pack) & FVA"]
    end

    subgraph Storage["Data & Persistence Layer"]
        Parquet[("Data Lakehouse Local<br/>data/processed/*.parquet")]
        DB[("PostgreSQL / Relational Schema<br/>10 Core Tables")]
    end

    Client <-->|JSON API Contracts| API
    API --> W1 --> W2 --> W3
    W1 & W2 & W3 <--> Parquet
    API & W3 <--> DB
```

### Tổ hợp Công nghệ (Tech Stack)
- **Data Engineering & AI/ML**: Python 3.12, Pandas, NumPy, PyArrow (Snappy Parquet), SciPy, Scikit-learn, Statsmodels (Holt-Winters ETS), LightGBM (Point $P_{50}$ & Quantile Regression $P_{10}, P_{90}$).
- **Backend API & Async Worker**: FastAPI, Pydantic, Uvicorn, Database-backed Non-Blocking Job Execution.
- **Frontend Web Dashboard**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4 (`npm run dev` / `npm run start` tại cổng `3000`).
- **Database**: PostgreSQL (10 bảng chuẩn hóa 3NF kết hợp `JSONB` và Partial/Composite Indexing).
- **Guardrails & Quality Gate**: Hệ thống kiểm soát 2 tầng (`AGENTS.md`, `GEMINI.md`, `scripts/vibe-guard.mjs`, `pytest`).

---

## 2. Năm Quy trình Cốt lõi của Hệ thống

### Quy trình 1: Chuẩn bị, Làm giàu & Việt hóa Dữ liệu (`Sprint 1 — Đã hoàn thành`)
- **Nguồn dữ liệu**: Bộ dữ liệu chuẩn quốc tế *Kaggle Store Item Demand Forecasting Challenge* ($913.000$ dòng: $10$ cửa hàng $\times$ $50$ mặt hàng $\times$ $1.826$ ngày), tích hợp cơ chế **Fallback Synthetic Data Generator** tự động sinh dữ liệu theo quy luật mùa vụ tuần/năm và nhiễu heteroskedastic khi chưa tải file Kaggle.
- **Dịch chuyển Thời gian Bảo toàn Thứ (Modulo-7 Time-Shifting)**:
  $$t_{\text{new}} = t_{\text{orig}} + \Delta t, \quad \Delta t = 4018 \text{ ngày} \equiv 0 \pmod 7$$
  Đưa dữ liệu gốc (`2013-01-01` $\to$ `2017-12-31`) về giai đoạn **`2024-01-02` $\to$ `2028-12-31`** mà vẫn giữ nguyên 100% chu kỳ mua sắm Thứ Hai – Chủ Nhật.
- **Bản địa hóa Siêu thị Việt Nam (50 SKUs $\times$ 3 Ngành hàng)**:
  - **Thực phẩm khô (`CAT-DRY`, 20 SKUs)**: Mì Hảo Hảo, Gạo ST25 Ông Cua, Nước mắm Nam Ngư, Dầu ăn Neptune...
  - **Đồ uống (`CAT-BEV`, 15 SKUs)**: Sữa tươi Vinamilk, TH true MILK, Bia Tiger, Nước khoáng La Vie, Coca-Cola...
  - **Hóa mỹ phẩm (`CAT-HPC`, 15 SKUs)**: Nước giặt OMO Matic, Nước rửa chén Sunlight, Dầu gội Clear, Kem đánh răng P/S...
- **Sinh Thuộc tính ERP Thực tế**:
  - `Selling_Price` & `Unit_Cost`: Giá bán lẻ VNĐ thực tế ($6.000\text{đ} - 198.000\text{đ}$) và giá vốn tính theo biên lợi nhuận gộp ngành hàng ($18\% - 28\%$), đảm bảo bất biến `Selling_Price > Unit_Cost > 0`.
  - `Supplier_Lead_Time_Days`: Lấy mẫu theo phân phối chuẩn quanh thời gian giao hàng đặc thù của từng Nhà cung cấp (`SUP-VNM`, `SUP-MSN`, `SUP-SUNTORY`, `SUP-UNILEVER`, `SUP-WILMAR`) và cắt cận dưới $\ge 1.0$ ngày.
  - `Current_Stock`: Sinh dựa trên nhu cầu trung bình từng `(store, item)` và số ngày tồn kho mục tiêu (`Days of Supply`), đảm bảo không âm.

### Quy trình 2: Phân loại Ma trận ABC-XYZ & Pipeline Học máy 3 Tầng *(Sprint 2)*
- **Ma trận 9 ô ABC-XYZ**: Kết hợp đóng góp doanh thu Pareto (`A` $\le 80\%$, `B` $80\%-95\%$, `C` $> 95\%$) với hệ số biến thiên nhu cầu $CV = \sigma / \mu$ (`X` $\le 0.5$, `Y` $0.5-1.0$, `Z` $> 1.0$) để gán mức phục vụ mục tiêu ($\alpha \in [90\%, 99\%]$).
- **Feature Engineering chống rò rỉ dữ liệu (Zero Data Leakage)**: Biến trễ (`lag_7`, `lag_14`, `lag_28`, `lag_364`), thống kê cửa sổ trượt dịch lùi qua mốc cắt $t_0$, mã hóa chu kỳ lượng giác ($\sin/\cos$) và biến ngoại sinh Lễ Tết Việt Nam + Khuyến mãi.
- **Walk-Forward Validation & 3-Tier Benchmark**: Đối sánh **Tier 1 (Seasonal Moving Average)** $\to$ **Tier 2 (Holt-Winters ETS)** $\to$ **Tier 3 (Global LightGBM Point $P_{50}$ & Quantile $P_{10}, P_{90}$)** theo bộ chỉ số **WMAPE**, **MAE**, **RMSE** và **Forecast Bias**.

### Quy trình 3: Chuyển hóa sang Quyết định Nhập hàng & HITL *(Sprint 3)*
- **Tồn kho an toàn ($SS$) & Điểm đặt hàng lại ($ROP$)**:
  $$\sigma_{DDLT} = \sqrt{\mu_L \cdot \sigma_e^2 + \left(\bar{\hat{y}}_L\right)^2 \cdot \sigma_L^2}, \qquad SS = \left\lceil Z_{\alpha} \times \sigma_{DDLT} \right\rceil, \qquad ROP = \left\lceil D_{\text{lead}} + SS \right\rceil$$
- **Số lượng đề xuất đặt hàng ($ROQ$)**: Tính toán mức bù đắp lên Order-Up-To ($S$) tuân thủ **MOQ** và bội số **Case Pack Size ($M$)**.
- **Human-in-the-Loop (HITL) & FVA**: Cho phép Demand Planner điều chỉnh dự báo kèm mã lý do bắt buộc và đo lường giá trị gia tăng của con người qua $\text{FVA} = \text{WMAPE}_{\text{AI}} - \text{WMAPE}_{\text{Consensus}}$.

### Quy trình 4 & 5: Kiến trúc Bất đồng bộ, Database Schema & Lộ trình *(Sprint 3–5)*
- Thiết kế chi tiết 10 bảng CSDL, luồng giao tiếp bất đồng bộ `POST /api/forecast/run` (`202 Accepted`), Sitemap 6 màn hình và kịch bản bảo vệ đồ án 3 bước.

---

## 3. Cấu trúc Thư mục Dự án (Project Structure)

```text
├── .agents/                          # Rào chắn cứng, Guardrails, Hooks & Bộ kỹ năng
├── .gitignore                        # Chặn đẩy file dữ liệu lớn, cache & log lên Git
├── AGENTS.md                         # Hiến pháp kiến trúc, Zero-Comment & Quy tắc Git
├── ARCHITECTURE.md                   # Kim chỉ nam kiến trúc, toán học & 5 Sprints
├── SITEMAP.md                        # Bản đồ 6 màn hình giao diện, route & phím tắt
├── SHEETMAP.md                       # Từ điển dữ liệu chi tiết 10 bảng / sheets
├── FEATURE_MAP.md & feature-map.json # Hợp đồng định vị tính năng & DOM selectors
├── requirements.txt                  # Danh sách thư viện Python chuẩn
├── data/
│   ├── raw/                          # Lưu train.csv từ Kaggle (bị ignore bởi Git)
│   └── processed/                    # Lưu Parquet đầu ra (bị ignore bởi Git)
├── scripts/
│   ├── pipeline_runner.py            # CLI chạy Data Pipeline (Sprint 1)
│   ├── forecasting_runner.py         # CLI chạy ABC-XYZ & 3-Tier ML Benchmark (Sprint 2)
│   ├── replenishment_runner.py       # CLI chạy Tối ưu tồn kho SS/ROP/ROQ & tạo PR (Sprint 3)
│   └── vibe-guard.mjs                # Công cụ rào chắn cứng kiểm tra tự động
├── src/
│   ├── app/
│   │   ├── api/main.py               # FastAPI REST APIs (Async Jobs, HITL Override, PR Approval)
│   │   ├── page.tsx                  # Route / — Executive Overview Dashboard
│   │   ├── catalog/page.tsx          # Route /catalog — Ma trận ABC-XYZ & Danh mục SKU
│   │   ├── forecasting/page.tsx      # Route /forecasting — Fan Chart P10-P90 & HITL Editor
│   │   ├── replenishment/page.tsx    # Route /replenishment — SS, ROP, ROQ & What-If Simulator
│   │   ├── requisitions/page.tsx     # Route /requisitions — Duyệt & Xuất CSV Đơn nhập hàng
│   │   └── operations/page.tsx       # Route /operations — Giám sát Pipeline Bất đồng bộ
│   ├── shared/
│   │   ├── components/               # AppShell & StatusBadge UI primitives
│   │   ├── types/supplyChain.ts      # TypeScript contracts đồng bộ Backend FastAPI
│   │   ├── utils/                    # apiClient & formatters
│   │   └── storage/relational_store.py # SQLite WAL Persistence (ERD Tables)
│   └── features/
│       ├── data-preparation/         # Slice 1 (Sprint 1): Tải, làm sạch, time-shift & 50 SKU VN
│       ├── executive-overview/       # Slice 6 (Sprint 4): UI Tổng quan KPI & Cảnh báo
│       ├── catalog-classification/   # Slice 2 (Sprint 2 & 4): ABC-XYZ Classifier & UI Heatmap
│       ├── demand-forecasting/       # Slice 3 (Sprint 2–4): 3-Tier ML Benchmark, FVA & Fan Chart UI
│       ├── inventory-replenishment/  # Slice 4 (Sprint 3 & 4): Stochastic ROP/SS & What-If UI
│       ├── purchase-requisition/     # Slice 5 (Sprint 3 & 4): Gom, Duyệt & Export CSV Đơn nhập
│       └── pipeline-operations/      # Slice 7 (Sprint 3 & 4): Async Job Monitor UI & Executor
└── tests/
    ├── test_data_pipeline.py         # 27 test cases Pytest (Sprint 1)
    ├── test_forecasting_pipeline.py  # 10 test cases Pytest (Sprint 2: Leakage, ABC-XYZ, Quantiles)
    └── test_replenishment_and_api.py # 7 test cases Pytest (Sprint 3: SS/ROP/ROQ, FVA, FastAPI)
```

---

## 4. Hướng dẫn Cài đặt & Chạy Thực tế (Quick Start)

### Bước 1: Cài đặt thư viện phụ thuộc
```powershell
python -m pip install -r requirements.txt
```

### Bước 2: Tải dữ liệu Kaggle (Tùy chọn)
Bộ dữ liệu sử dụng là **Store Item Demand Forecasting Challenge**:
- Link Kaggle: https://www.kaggle.com/competitions/demand-forecasting-kernels-only/data
- Lệnh tải bằng Kaggle CLI:
  ```powershell
  kaggle competitions download -c demand-forecasting-kernels-only -p data/raw --unzip
  ```
*(Nếu chưa có tài khoản/API key Kaggle, hệ thống sẽ tự động kích hoạt bộ sinh dữ liệu tổng hợp chuẩn xác 913.000 dòng tại `data/raw/train.csv` ở Bước 3).*

### Bước 3: Chạy Data Pipeline, AI Benchmark & Replenishment Engine (Sprint 1–3)
```powershell
python scripts/pipeline_runner.py
python scripts/forecasting_runner.py
python scripts/replenishment_runner.py
uvicorn src.app.api.main:app --reload --port 8000
```
Kết quả đầu ra trong `data/processed/`:
- `daily_sales_enriched.parquet` ($913.000$ dòng $\times$ $24$ cột, nén Snappy).
- `abc_xyz_classification.parquet` ($500$ chuỗi SKU-Store kèm Service Level & Z-score).
- `walk_forward_validation_results.parquet` ($28.000$ dòng kiểm định 4 Folds), `sku_model_leaderboard.parquet`, `forecast_results_detail.parquet` ($7.000$ dòng dự báo 14 ngày tới với dải tin cậy $P_{10}, P_{50}, P_{90}$) và `benchmark_summary.json`.
- `replenishment_plan_rop.parquet`, `replenishment_summary.json`, `purchase_requisitions.parquet` và CSDL quan hệ `supply_chain.db` (SQLite WAL).

### Bước 4: Khởi chạy Web Dashboard (Next.js — Sprint 4 & 5)
```powershell
python scripts/evaluation_runner.py
npm install
npm run build
npm run start -- -p 3000
```
Hoặc khởi chạy toàn bộ qua **Docker Compose** hoặc script local:
```powershell
docker compose up --build -d
powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
```
Mở trình duyệt tại `http://localhost:3000` (đã cấu hình rewrite `/api/v1/*` tới FastAPI cổng `8000`). Kịch bản thuyết trình 3 bước xem tại `DEFENSE_DEMO_SCRIPT.md`.

### Bước 5: Chạy Kiểm thử Tự động & Rào chắn Kiến trúc
```powershell
python -m pytest tests/ -v
npm run typecheck
node scripts/vibe-guard.mjs --all
```

---

## 5. Tiến độ Triển khai & Kết quả Thực nghiệm (Implementation Status)

| Giai đoạn | Hạng mục | Trạng thái | Kết quả Kiểm chứng |
| :--- | :--- | :---: | :--- |
| **Phase 0** | Thiết kế Kiến trúc, Toán học, Sitemap & Sheetmap (Workflows 1–5) | ✅ Hoàn tất | `ARCHITECTURE.md`, `SITEMAP.md`, `SHEETMAP.md`, `DE_CUONG_DO_AN.md` |
| **Sprint 1** | Data Preparation, Time-Shifting, 50 SKU VN & ERP Synthesis | ✅ Hoàn tất | `27/27 pytest PASS`, `vibe-guard PASS 100%`, `913.000 rows Parquet` |
| **Sprint 2** | ABC-XYZ Classification, Zero-Leakage Features & 3-Tier ML Benchmark | ✅ Hoàn tất | `10/10 pytest PASS`, Tier 3 LightGBM đạt **WMAPE 10.25% / Bias +0.45%** |
| **Sprint 3** | Stochastic Replenishment ($SS, ROP, ROQ$), HITL ($FVA$) & FastAPI Async Backend | ✅ Hoàn tất | `7/7 pytest PASS`, `500` chính sách kho & `4` PRs (`83.03M VNĐ`) |
| **Sprint 4** | Next.js 15 Web Dashboard (6 Màn hình, Fan Chart SVG, What-If & HITL Studio) | ✅ Hoàn tất | `tsc & next build PASS`, `vibe-guard PASS 100%`, `10/10 Browser/CDP Verified (0 Errors)` |
| **Sprint 5** | Thực nghiệm Đối sánh Chính sách Tồn kho ($FVA$), Docker & Bảo vệ Đồ án | ✅ Hoàn tất | `3/3 pytest PASS` (**47/47 total**), giảm **98.99% đứt hàng**, `Dockerfile` & `DEFENSE_DEMO_SCRIPT.md` |

### Kết quả Đối sánh 3 Tầng Mô hình Thực nghiệm (4-Fold Walk-Forward trên 500 chuỗi = 28.000 điểm kiểm định)

| Tầng Mô hình | WMAPE (%) | Portfolio WMAPE (%) | MAE | RMSE | Forecast Bias (%) | Số chuỗi thắng (Champion) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Tier 1: Seasonal Moving Average (`SMA-4W`)** | 13.87% | 13.91% | 8.247 | 11.202 | +10.06% | 0 / 500 |
| **Tier 2: Holt-Winters Damped Trend (`ETS`)** | 11.87% | 12.04% | 7.059 | 9.762 | +3.30% | 28 / 500 |
| **Tier 3: Global LightGBM (`P50` & Quantile `P10-P90`)** | **10.25%** | **10.33%** | **6.098** | **8.439** | **+0.45%** | **472 / 500** |

### Kết quả Thực nghiệm Chính sách Tồn kho (Backtest 30 ngày ghép cặp trên 15.000 ngày-SKU) & FVA

| Chính sách / Kịch bản | Ngày đứt hàng | Tỷ lệ đứt hàng (%) | Unit Fill Rate (%) | Số ngày tồn kho TB (`DoS`) | Tuân thủ `MOQ/Case Pack` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Đặt hàng cảm tính (`SMA-7D`)** | 2.514 | 16.76% | 87.11% | 2.18 ngày | — |
| **AI LightGBM + Stochastic `ROP/SS`** | **25** *(giảm 98.99%)* | **0.17%** | **99.95%** *(+12.84%)* | **5.40 ngày** | **100%** |

- **Thực nghiệm FVA (`28.000` quan sát):** AI Baseline = **10.25% WMAPE**; điều chỉnh HITL có cơ sở theo sự kiện = **9.78% WMAPE** (**`FVA = +0.47%`**, `POSITIVE_VALUE_ADDED`); điều chỉnh cảm tính cộng đồng loạt +12% = **14.85% WMAPE** (**`FVA = -4.60%`**, `DESTRUCTIVE_OVERRIDE`).
