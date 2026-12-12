# BẢN ĐỒ TÍNH NĂNG (FEATURE MAP)

Dự án: **Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng**
Kiến trúc: **Feature-Isolated Architecture** (`src/features/`)
Tham chiếu chi tiết: [SITEMAP.md](./SITEMAP.md) & [SHEETMAP.md](./SHEETMAP.md)

---

## Danh Sách Màn Hình & Tính Năng Cốt Lõi

| ID | Tên Màn Hình | Route | Thư mục Cô lập (`featureDir`) | File Khởi đầu (`entryFile`) | Phím tắt (`shortcuts`) | Root Selector |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `executive-overview` | Executive Supply Chain Dashboard | `/` | `src/features/executive-overview` | `src/app/page.tsx` | `Alt+1`, `Ctrl+R` | `[data-testid="screen-executive-overview"]` |
| `catalog-classification` | Danh mục SKU & Ma trận ABC-XYZ | `/catalog` | `src/features/catalog-classification` | `src/app/catalog/page.tsx` | `Alt+2`, `Ctrl+F` | `[data-testid="screen-catalog-classification"]` |
| `demand-forecasting` | AI Forecasting & HITL Consensus Studio | `/forecasting` | `src/features/demand-forecasting` | `src/app/forecasting/page.tsx` | `Alt+3`, `Ctrl+Enter`, `Alt+E` | `[data-testid="screen-demand-forecasting"]` |
| `inventory-replenishment` | Tối ưu Tồn kho (SS, ROP) & Đề xuất (ROQ) | `/replenishment` | `src/features/inventory-replenishment` | `src/app/replenishment/page.tsx` | `Alt+4`, `Alt+G` | `[data-testid="screen-inventory-replenishment"]` |
| `purchase-requisition` | Phê duyệt Đơn Đặt Hàng (Purchase Requisitions) | `/requisitions` | `src/features/purchase-requisition` | `src/app/requisitions/page.tsx` | `Alt+5`, `Alt+A` | `[data-testid="screen-purchase-requisition"]` |
| `pipeline-operations` | Quản lý Data Pipeline & Huấn luyện AI | `/operations` | `src/features/pipeline-operations` | `src/app/operations/page.tsx` | `Alt+6` | `[data-testid="screen-pipeline-operations"]` |
