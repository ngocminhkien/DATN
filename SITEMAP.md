# SITEMAP — BẢN ĐỒ MÀN HÌNH & LUỒNG ĐIỀU HƯỚNG HỆ THỐNG

Dự án: **Hệ thống Dự báo Nhu cầu Hàng hóa & Tối ưu hóa Kế hoạch Đặt hàng lại (Demand Forecasting & Inventory Replenishment System)**

---

## 1. Sơ đồ Phân cấp Điều hướng Tổng thể (Navigation Hierarchy)

```mermaid
flowchart TD
    Root["/ (App Shell & Global Navigation)"]
    
    Root --> S1["1. /overview<br/>Executive Supply Chain Dashboard"]
    Root --> S2["2. /catalog-matrix<br/>Danh mục SKU & Ma trận ABC-XYZ"]
    Root --> S3["3. /forecast-studio<br/>AI Forecasting & HITL Consensus Studio"]
    Root --> S4["4. /replenishment<br/>Tối ưu Tồn kho (SS, ROP) & Đề xuất Đặt hàng (ROQ)"]
    Root --> S5["5. /purchase-orders<br/>Phê duyệt Đơn Đặt Hàng (Purchase Requisitions)"]
    Root --> S6["6. /data-pipeline<br/>Quản lý Dữ liệu, ETL & Lịch sử Huấn luyện"]

    S2 --> S2_1["Chi tiết SKU: Lịch sử Bán hàng, Stock-out & Lead Time"]
    S3 --> S3_1["So sánh Benchmark 3 Tầng Mô hình (Naive vs HW vs LightGBM)"]
    S3 --> S3_2["Hộp thoại Điều chỉnh Dự báo (HITL Override + Reason Code)"]
    S3 --> S3_3["Báo cáo Hiệu quả Con người (Forecast Value Added - FVA)"]
    S4 --> S4_1["Mô phỏng What-If Service Level (90% - 99%)"]
    S5 --> S5_1["Chi tiết Phiếu Đề xuất Nhập hàng theo Nhà cung cấp & Xuất CSV/PDF"]
```

---

## 2. Chi tiết Các Màn hình Chức năng (Screen Specifications)

| STT | Mã Màn Hình (`id`) | Đường dẫn (`route`) | Thư mục Cô lập (`featureDir`) | Chức năng Nghiệp vụ Cốt lõi | Phím tắt (`shortcuts`) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | `executive-overview` | `/` | `src/features/executive-overview` | Tổng quan KPI toàn chuỗi: Tổng doanh thu dự báo, WMAPE toàn hệ thống, Tỷ lệ phục vụ (Service Level), Giá trị tồn kho hiện tại, Số mã hàng báo động đỏ (`CRITICAL`). | `Alt+1`: Mở nhanh Overview<br/>`Ctrl+R`: Làm mới chỉ số |
| **2** | `catalog-classification` | `/catalog` | `src/features/catalog-classification` | Quản lý 60–100 SKU tại 3 Cửa hàng; Bảng Ma trận nhiệt 9 ô **ABC-XYZ** (Pareto Doanh thu $\times$ Hệ số biến thiên $CV$); Xem lịch sử đứt hàng (`is_stockout`) và nhu cầu khôi phục (`uncensored_demand`). | `Alt+2`: Mở Ma trận ABC-XYZ<br/>`Ctrl+F`: Tìm nhanh SKU |
| **3** | `demand-forecasting` | `/forecasting` | `src/features/demand-forecasting` | Biểu đồ Chuỗi thời gian tương tác (Doanh số thực vs Dự báo $P_{50}$ + Dải tin cậy $P_{10}-P_{90}$); Bảng đối sánh WMAPE/MAE/RMSE/Bias của 3 tầng mô hình; Giao diện **Human-in-the-Loop (HITL)** chỉnh sửa số dự báo kèm Reason Code và tính chỉ số **FVA**. | `Alt+3`: Mở Studio Dự báo<br/>`Ctrl+Enter`: Kích hoạt chạy Dự báo<br/>`Alt+E`: Chỉnh sửa dự báo (Override) |
| **4** | `inventory-replenishment` | `/replenishment` | `src/features/inventory-replenishment` | Bảng tính toán tự động Tồn kho an toàn ($SS$), Điểm đặt hàng lại ($ROP$), Mức tồn mục tiêu ($S$), Vị thế tồn kho ($IP$) và Số lượng đề xuất đặt ($ROQ$) theo MOQ & Quy cách thùng; Bộ lọc cảnh báo `CRITICAL`, `WARNING`, `HEALTHY`, `OVERSTOCK`. | `Alt+4`: Mở Kế hoạch Tồn kho<br/>`Alt+G`: Sinh đề xuất đặt hàng hàng loạt |
| **5** | `purchase-requisition` | `/requisitions` | `src/features/purchase-requisition` | Quản lý danh sách Phiếu đề xuất nhập hàng gom nhóm theo Nhà cung cấp (`Supplier`); Luồng phê duyệt (`DRAFT` $\to$ `PENDING` $\to$ `APPROVED` $\to$ `REJECTED`); Xuất phiếu đặt hàng chuẩn ERP. | `Alt+5`: Mở Duyệt đơn hàng<br/>`Alt+A`: Phê duyệt phiếu đang chọn |
| **6** | `pipeline-operations` | `/operations` | `src/features/pipeline-operations` | Theo dõi tiến độ Background Jobs (ETL Data Pipeline, Phân nhóm ABC-XYZ, Huấn luyện lại mô hình AI); Xem nhật ký `ForecastRuns` và cấu hình tham số hệ thống. | `Alt+6`: Mở Quản lý Pipeline |
