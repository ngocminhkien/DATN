# ĐỀ CƯƠNG ĐỒ ÁN TỐT NGHIỆP (CHUẨN KHOA CNTT – ĐẠI HỌC ĐẠI NAM)

**ĐẠI HỌC ĐẠI NAM – KHOA CÔNG NGHỆ THÔNG TIN**

- **Tên đề tài tiếng Việt:** **Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng**
- **Tên đề tài tiếng Anh:** *Sales-Driven Demand Forecasting and Inventory Replenishment System*
- **Sinh viên thực hiện:** Ngọc Minh Kiên – Mã SV: `1771020401`
- **Lớp / Ngành:** `CNTT17 - 07` – Công nghệ Thông tin
- **Giảng viên hướng dẫn:** ThS. Phạm Văn Tiệp
- **Thời gian thực hiện:** Từ ngày `19/10/2026` đến ngày `24/01/2027`

---

## 1. THÔNG TIN CHUNG
- **Tên đề tài tiếng Việt:** Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng
- **Tên đề tài tiếng Anh:** Sales-Driven Demand Forecasting and Inventory Replenishment System
- **Sinh viên thực hiện:** Ngọc Minh Kiên – `1771020401`
- **Lớp/Ngành:** `CNTT17 - 07` – Công nghệ Thông tin
- **Giảng viên hướng dẫn:** ThS. Phạm Văn Tiệp
- **Thời gian thực hiện:** Từ ngày `19/10/2026` đến ngày `24/01/2027`

---

## 2. LÝ DO CHỌN ĐỀ TÀI
Trong hoạt động kinh doanh bán lẻ và quản trị chuỗi cung ứng hiện đại, công tác lập kế hoạch nhập hàng và kiểm soát tồn kho đóng vai trò quyết định đến dòng tiền, doanh thu và mức độ hài lòng của khách hàng. Tuy nhiên, tại nhiều cửa hàng và chuỗi siêu thị vừa và nhỏ hiện nay, việc quyết định khi nào cần nhập hàng và nhập số lượng bao nhiêu vẫn chủ yếu dựa trên kinh nghiệm cá nhân hoặc phương pháp trung bình đơn giản, chưa khai thác hiệu quả dữ liệu bán hàng lịch sử.

Cách làm thủ công này thường dẫn đến hai hệ quả nghiêm trọng song hành: (1) Nhập hàng chậm trễ hoặc thiếu hụt khi không kịp phản ứng trước biến động nhu cầu theo ngày trong tuần, mùa vụ, dịp lễ Tết hoặc các đợt khuyến mãi, dẫn đến tình trạng đứt hàng (*Stock-out*), mất cơ hội bán hàng và làm giảm uy tín thương hiệu; (2) Nhập hàng quá mức (*Over-ordering*) do dự phòng cảm tính cao hơn sức bán thực tế, gây tồn kho quá mức (*Overstock*), ứ đọng vốn lưu động, tăng chi phí lưu kho và rủi ro hư hỏng, hết hạn sử dụng đối với nhóm hàng tiêu dùng nhanh (FMCG).

Sự phát triển của Khoa học Dữ liệu và Học máy (*Machine Learning*) trên dữ liệu chuỗi thời gian cho phép chuyển hóa dữ liệu giao dịch bán hàng lịch sử thành các dự báo định lượng có độ tin cậy cao. Khi kết hợp mô hình dự báo nhu cầu với bài toán tối ưu tồn kho (Tồn kho an toàn $SS$, Điểm đặt hàng lại $ROP$, Lượng đặt hàng đề xuất $ROQ$) và nền tảng Web quản trị trực quan có sự tham gia điều chỉnh của người lập kế hoạch (*Human-in-the-Loop*), doanh nghiệp có thể ra quyết định nhập hàng chính xác, minh bạch và kịp thời.

---

## 3. MỤC TIÊU ĐỀ TÀI

### 3.1. Mục tiêu tổng quát
Xây dựng hệ thống phần mềm hoàn chỉnh kết hợp phân tích dữ liệu lịch sử, học máy dự báo nhu cầu tiêu thụ theo chuỗi thời gian và động cơ tối ưu kế hoạch nhập hàng ($SS, ROP, ROQ, FVA$), giúp doanh nghiệp bán lẻ chủ động quyết định đúng thời điểm và đúng số lượng cần nhập.

### 3.2. Mục tiêu cụ thể
Khảo sát và phân tích dữ liệu lịch sử bán hàng đa cửa hàng; thống kê nhóm mặt hàng bán chạy và tự động phân loại danh mục theo ma trận **ABC-XYZ** (Pareto doanh thu kết hợp hệ số biến thiên nhu cầu $CV$).

Thiết kế quy trình tiền xử lý dữ liệu (dịch chuyển thời gian bảo toàn thứ trong tuần $\text{Mod } 7$, bản địa hóa $50$ mã SKU siêu thị Việt Nam, mô phỏng thuộc tính kho vận), bộ đặc trưng chống rò rỉ dữ liệu, mô hình dự báo 3 tầng và thuật toán lập kế hoạch nhập hàng ($SS, ROP, ROQ, FVA$) cùng kiến trúc hệ thống bất đồng bộ.

Xây dựng, cài đặt hoàn chỉnh *Data Pipeline*, mô hình đối sánh 3 tầng (*Seasonal Moving Average*, *Holt-Winters ETS*, *LightGBM* kèm khoảng tin cậy $P_{10}–P_{90}$), Backend API bất đồng bộ và giao diện Web quản trị trực quan.

Kiểm thử toàn diện bằng Pytest và đánh giá thực nghiệm qua *Walk-Forward Validation* theo bộ chỉ số dự báo (`WMAPE`, `MAE`, `RMSE`, `Forecast Bias`) cùng hiệu quả tối ưu tồn kho (giảm đứt hàng, số ngày tồn kho `DoS`, chỉ số `FVA`).

---

## 4. ĐỐI TƯỢNG VÀ PHẠM VI

### 4.1. Đối tượng nghiên cứu / đối tượng sử dụng
Đối tượng nghiên cứu là quy trình phân tích dữ liệu bán hàng lịch sử, thuật toán dự báo chuỗi thời gian, bài toán tối ưu tồn kho ngẫu nhiên ($SS, ROP, ROQ$) và kiến trúc phần mềm hỗ trợ quyết định nhập hàng. Đối tượng sử dụng hệ thống gồm Nhân viên lập kế hoạch nhu cầu (*Demand Planner*), Quản lý chuỗi cung ứng (*Supply Chain Manager*) và Quản trị viên hệ thống (*System Admin*).

### 4.2. Phạm vi đề tài
**Phạm vi nghiệp vụ/chuyên môn:** Tập trung vào chuỗi siêu thị bán lẻ hàng tiêu dùng nhanh (FMCG) với 3 ngành hàng chủ lực (*Thực phẩm khô, Đồ uống, Hóa mỹ phẩm*); xử lý khép kín từ phân tích dữ liệu bán hàng theo ngày, phân loại ABC-XYZ, dự báo sản lượng đến tính toán ngưỡng nhập hàng $SS/ROP/ROQ$ và duyệt phiếu đề xuất nhập.

**Đối tượng người dùng:** *Demand Planner* (phân tích dự báo, điều chỉnh tay HITL kèm mã lý do, tạo phiếu đề xuất), *Supply Chain Manager* (theo dõi KPI, hiệu quả FVA, phê duyệt đơn hàng) và *System Admin* (vận hành pipeline và danh mục).

**Phạm vi dữ liệu:** Bộ dữ liệu gốc *Kaggle Store Item Demand Forecasting* ($10$ cửa hàng $\times 50$ mặt hàng $\times 5$ năm = $913.000$ bản ghi theo ngày) được bản địa hóa sang $50$ mã SKU siêu thị Việt Nam và dịch chuyển thời gian ($\text{Mod } 7: t_{\text{mới}} = t_{\text{gốc}} + 4.018$ ngày) về giai đoạn `2024` trở đi. Nguyên tắc mô phỏng thuộc tính kho vận và xử lý ngoại sinh: (1) `Selling_Price` tham chiếu mặt bằng giá bán lẻ VNĐ theo từng ngành hàng, `Unit_Cost` suy ra từ biên lợi nhuận gộp $18\%–28\%$ (đảm bảo $0 < \text{Unit\_Cost} < \text{Selling\_Price}$); (2) `Supplier_Lead_Time_Days` lấy mẫu theo phân phối chuẩn đặc thù từng nhà cung cấp và cắt cận dưới $\ge 1,0$ ngày để phản ánh độ lệch thời gian giao hàng $\sigma_L$; (3) `Current_Stock` tính từ nhu cầu bình quân ngày $\times$ số ngày tồn kho mục tiêu ($5–18$ ngày), không âm; (4) Mùa vụ, lễ Tết và khuyến mãi: giữ nguyên $100\%$ chu kỳ Thứ Hai – Chủ nhật từ dữ liệu gốc nhờ phép dịch chuyển chia hết cho 7, đồng thời bổ sung cờ lịch Tết Âm lịch/Dương lịch Việt Nam, ngày lễ bán lẻ và cờ khuyến mãi tại tầng đặc trưng để mô hình học tác động ngoại sinh mà không làm sai lệch chuỗi bán hàng lịch sử.

**Phạm vi công nghệ:** Python 3.12 (Pandas, NumPy, PyArrow, Scikit-learn, Statsmodels, LightGBM), FastAPI + Async Worker, SQLite (WAL) / PostgreSQL & Apache Parquet, Next.js 15 (React 19) + Tailwind CSS, Pytest và Docker.

**Nội dung chưa thực hiện:** Không đi sâu vào nghiệp vụ kế toán tài chính, hóa đơn điện tử, quản lý nhân sự hay bài toán định tuyến vận tải giao hàng (VRP).

---

## 5. PHƯƠNG PHÁP VÀ CÔNG NGHỆ DỰ KIẾN

### 5.1. Phương pháp thực hiện
Khảo sát tài liệu lý thuyết về ma trận phân loại ABC-XYZ, các mô hình dự báo chuỗi thời gian (SMA, Holt-Winters ETS, LightGBM) và mô hình quản trị tồn kho ngẫu nhiên ($SS, ROP, ROQ, FVA$).

Thu thập dữ liệu bán lẻ thực tế, áp dụng dịch chuyển thời gian $\text{Mod } 7$ giữ nguyên chu kỳ thứ trong tuần, làm giàu thuộc tính kho vận và phân tích yêu cầu các tác nhân nghiệp vụ.

Phân tích, thiết kế kiến trúc phần mềm cô lập tính năng (*Feature-Isolated Architecture*), lược đồ CSDL quan hệ (ERD), API bất đồng bộ và pipeline đặc trưng chống rò rỉ dữ liệu.

Xây dựng tuần tự theo từng Sprint từ Data Pipeline, động cơ ABC-XYZ, AI Forecasting Engine, Replenishment Engine đến giao diện Web Dashboard.

Kiểm thử tự động bằng Pytest và thực nghiệm *Walk-Forward Validation* 4 Folds để đối sánh định lượng 3 tầng mô hình cùng hiệu quả gợi ý đặt hàng.

### 5.2. Công nghệ, công cụ dự kiến

| Hạng mục | Công nghệ / công cụ dự kiến | Mục đích sử dụng |
| :--- | :--- | :--- |
| **Ngôn ngữ lập trình** | Python 3.12, TypeScript / JavaScript | Xây dựng Data Pipeline, mô hình AI/ML, Backend API và giao diện Web |
| **Cơ sở dữ liệu** | SQLite (WAL) / PostgreSQL 16, Apache Parquet (PyArrow) | Lưu trữ dữ liệu giao dịch, kết quả dự báo, chính sách kho và đơn hàng |
| **Framework / nền tảng** | FastAPI, LightGBM, Statsmodels, Scikit-learn, Next.js 15 (React 19) + Tailwind CSS | Huấn luyện mô hình 3 tầng, cung cấp REST API bất đồng bộ và Web Dashboard |
| **Thiết kế / kiểm thử** | Pytest, Mermaid, Chrome DevTools, Docker | Vẽ sơ đồ kiến trúc/ERD, kiểm thử tự động pipeline và đóng gói triển khai |
| **Quản lý mã nguồn** | Git, GitHub (`ngocminhkien/DATN`) | Quản lý phiên bản mã nguồn, tài liệu kiến trúc và kiểm soát chất lượng |

---

## 6. NỘI DUNG THỰC HIỆN
**Tìm hiểu cơ sở lý thuyết và các giải pháp liên quan:** Nghiên cứu tổng quan bài toán bán lẻ FMCG, ma trận ABC-XYZ, dự báo chuỗi thời gian (SMA, Holt-Winters ETS, LightGBM Quantile Regression), Walk-Forward Validation và công thức quản trị tồn kho ($SS, ROP, ROQ, FVA$).

**Khảo sát và phân tích yêu cầu:** Xác định các tác nhân (*Demand Planner, Supply Chain Manager, System Admin, AI Worker*), xây dựng sơ đồ Use Case, đặc tả yêu cầu chức năng/phi chức năng và chuẩn hóa từ điển 10 bảng dữ liệu (`SHEETMAP.md`).

**Thiết kế giải pháp:** Thiết kế quy trình tiền xử lý dữ liệu ($\text{Mod } 7$, 50 SKU Việt Nam, giả định mô phỏng kho vận), bộ đặc trưng chống rò rỉ, công thức và luồng lập kế hoạch nhập hàng ($SS, ROP, ROQ, FVA$), kiến trúc tách biệt Backend API – AI Worker bất đồng bộ (`ARCHITECTURE.md`), lược đồ CSDL 10 bảng (`SHEETMAP.md`) và Sitemap 6 màn hình giao diện (`SITEMAP.md`).

**Xây dựng/triển khai:** Cài đặt Data Preparation, ABC-XYZ, huấn luyện & đối sánh 3 tầng mô hình, động cơ tính $SS/ROP/ROQ/FVA$, Backend API và giao diện Web Dashboard 6 màn hình.

**Kiểm thử/thực nghiệm:** Triển khai bộ test Pytest; chạy Walk-Forward 4 Folds đối sánh `WMAPE`, `MAE`, `RMSE`, `Bias` và mô phỏng hiệu quả giảm đứt hàng / tối ưu số ngày tồn kho.

**Hoàn thiện sản phẩm và báo cáo:** Đóng gói chạy trên Local/Docker, đẩy mã nguồn sạch lên GitHub, viết báo cáo đồ án tốt nghiệp và chuẩn bị demo bảo vệ.

---

## 7. SẢN PHẨM DỰ KIẾN
**Báo cáo đồ án tốt nghiệp.**

**Mã nguồn chương trình:** Kho lưu trữ GitHub (`https://github.com/ngocminhkien/DATN`).

**Hệ thống/ứng dụng/mô hình:** Ứng dụng Web Dashboard 6 màn hình, dịch vụ FastAPI bất đồng bộ và động cơ dự báo AI 3 tầng + tối ưu tồn kho.

**Cơ sở dữ liệu hoặc bộ dữ liệu:** Bộ dữ liệu 913.000 bản ghi (50 SKU siêu thị Việt Nam × 10 cửa hàng × 5 năm) định dạng Parquet và lược đồ CSDL quan hệ 10 bảng.

**Kết quả thực nghiệm/đánh giá:** Bảng đối sánh 3 tầng mô hình (`WMAPE`, `MAE`, `RMSE`, `Bias`), ma trận ABC-XYZ và kết quả thực nghiệm đối sánh chính sách đặt hàng (`DoS`, Fill Rate, `FVA`).

**Tài liệu hướng dẫn cài đặt và sử dụng:** `README.md` và `DEFENSE_DEMO_SCRIPT.md`.

**Sản phẩm khác:** Bộ tài liệu thiết kế đồng bộ (`ARCHITECTURE.md`, `SITEMAP.md`, `SHEETMAP.md`) và bộ kịch bản kiểm thử tự động Pytest / E2E.

---

## 8. TIÊU CHÍ ĐÁNH GIÁ KẾT QUẢ
**Tiêu chí mô hình dự báo & chống rò rỉ dữ liệu:** Đánh giá Walk-Forward 4 Folds trên 500 chuỗi ($28.000$ điểm kiểm định); mô hình học máy tầng 3 (LightGBM) đạt `WMAPE < 12%` và `|Forecast Bias| < 5%` (vượt trội SMA & Holt-Winters), đảm bảo $P_{10} \le P_{50} \le P_{90}$ trên 100% dự báo và $0\%$ rò rỉ dữ liệu.

**Tiêu chí hiệu quả tồn kho & tương tác người dùng ($SS, ROP, ROQ, FVA$):** Công thức $SS$ và $ROP$ phản ánh đồng thời sai số dự báo và biến động Lead Time; 100% mã SKU chạm ngưỡng $ROP$ sinh $ROQ$ hợp lệ (bội số Case Pack, $\ge \text{MOQ}$); đánh giá giảm tỷ lệ đứt hàng (*Stock-out*), tối ưu số ngày tồn kho (`DoS`), mức phục vụ mục tiêu ($90\%–99\%$) và chỉ số `FVA = WMAPE_AI - WMAPE_Consensus`.

**Tiêu chí kỹ thuật & kiểm thử hệ thống:** Dữ liệu sau xử lý đảm bảo $0$ giá trị null và thỏa mãn mọi bất biến kho vận ($0 < \text{Unit\_Cost} < \text{Selling\_Price}$, Lead Time $\ge 1,0$ ngày, tồn kho $\ge 0$); 100% test cases Pytest đạt `PASSED`; Web Dashboard 6 màn hình vận hành bất đồng bộ không treo, 0 lỗi console/network khi kiểm thử tích hợp E2E.

---

## 9. KẾ HOẠCH THỰC HIỆN

| Tuần / Giai đoạn | Nội dung công việc | Kết quả dự kiến | Xác nhận GVHD |
| :--- | :--- | :--- | :---: |
| **Tuần 1 – 2** (`19/10 – 01/11/2026`) | Tìm hiểu đề tài, lý thuyết ABC-XYZ, SS/ROP/ROQ; khảo sát bài toán và thiết kế kiến trúc. | Đề cương đồ án và bộ tài liệu thiết kế đồng bộ (`ARCHITECTURE.md`, `SITEMAP.md`, `SHEETMAP.md`). | |
| **Tuần 3 – 4** (`02/11 – 15/11/2026`) | Xây dựng Data Pipeline: làm sạch dữ liệu Kaggle, dịch chuyển thời gian Mod 7, bản địa hóa 50 SKU Việt Nam, mô phỏng thuộc tính kho. | Module `data-preparation`, tệp Parquet chuẩn hóa và 27 test cases Pytest. | |
| **Tuần 5 – 7** (`16/11 – 06/12/2026`) | Cài đặt phân loại ABC-XYZ, Feature Engineering chống rò rỉ dữ liệu, đối sánh 3 tầng mô hình (SMA, Holt-Winters, LightGBM). | Module `catalog-classification`, `demand-forecasting`, bảng Benchmark `WMAPE/Bias`. | |
| **Tuần 8 – 9** (`07/12 – 20/12/2026`) | Cài đặt động cơ tính SS, ROP, ROQ, luồng Human-in-the-Loop (FVA) và hệ thống Backend API bất đồng bộ. | RESTful APIs, Async AI Worker và kết nối CSDL hoàn chỉnh. | |
| **Tuần 10 – 11** (`21/12/2026 – 03/01/2027`) | Xây dựng giao diện Web Dashboard 6 màn hình (Tổng quan KPI, Ma trận ABC-XYZ, Studio Dự báo $P_{10}–P_{90}$ & HITL, Tối ưu tồn kho What-If, Duyệt đơn nhập hàng, Giám sát Pipeline bất đồng bộ). | Ứng dụng Web hoàn chỉnh kết nối Backend & AI Engine. | |
| **Tuần 12 – 13** (`04/01 – 17/01/2027`) | Kiểm thử tích hợp toàn hệ thống (E2E), thực nghiệm đánh giá hiệu quả tồn kho (`DoS`, giảm đứt hàng, `FVA`) và chỉnh sửa lỗi. | Kết quả thực nghiệm đầy đủ, báo cáo kiểm thử E2E đạt 100%. | |
| **Tuần 14** (`18/01 – 24/01/2027`) | Hoàn thiện quyển báo cáo đồ án tốt nghiệp, đóng gói mã nguồn và chuẩn bị slide, kịch bản demo bảo vệ. | Quyển báo cáo đồ án hoàn chỉnh, mã nguồn sạch và slide bảo vệ. | |

---

## 10. DỰ KIẾN BỐ CỤC BÁO CÁO
**Chương 1: Cơ sở lý thuyết và Tổng quan bài toán**
- 1.1. Tổng quan bài toán dự báo nhu cầu và quản trị tồn kho bán lẻ (FMCG)
- 1.2. Phân loại danh mục (ABC-XYZ) và chính sách quản trị tồn kho (SS, ROP, ROQ, FVA)
- 1.3. Mô hình dự báo chuỗi thời gian (SMA, Holt-Winters, LightGBM) và độ đo đánh giá

**Chương 2: Phân tích và Thiết kế Hệ thống**
- 2.1. Khảo sát bài toán, phân tích yêu cầu và tác nhân/use case
- 2.2. Quy trình tiền xử lý dữ liệu, dịch chuyển thời gian (Mod 7), bản địa hóa 50 SKU và tạo đặc trưng
- 2.3. Thiết kế thuật toán dự báo, phân loại và lập kế hoạch nhập hàng (SS, ROP, ROQ, FVA)
- 2.4. Thiết kế kiến trúc hệ thống, cơ sở dữ liệu, API và giao diện Web

**Chương 3: Cài đặt Hệ thống, Thực nghiệm và Đánh giá**
- 3.1. Cài đặt môi trường, Data Pipeline và các module lõi (ABC-XYZ, Dự báo, Tối ưu tồn kho)
- 3.2. Xây dựng Backend API bất đồng bộ và giao diện Web quản trị (HITL, duyệt đơn)
- 3.3. Thực nghiệm, đối sánh mô hình và đánh giá hiệu quả đề xuất đặt hàng
- 3.4. Kiểm thử hệ thống, đánh giá hạn chế và hướng phát triển

---

## 11. TÀI LIỆU THAM KHẢO DỰ KIẾN
**Tài liệu tiếng Việt:**
1. Nguyễn Thành Hiếu (Chủ biên), “Giáo trình Quản trị chuỗi cung ứng,” NXB Đại học Kinh tế Quốc dân, 2022.
2. Nguyễn Văn Ba, “Phân tích và thiết kế hệ thống thông tin,” NXB Đại học Quốc gia Hà Nội, 2006.
3. Nguyễn Trí Thành, Hà Quang Thụy, Nguyễn Hà Nam, “Giáo trình Khai phá dữ liệu,” NXB Đại học Quốc gia Hà Nội, 2013.
4. Hoàng Xuân Huấn, “Giáo trình Học máy,” NXB Đại học Quốc gia Hà Nội, 2015.

**Tài liệu tiếng Anh:**
5. Rob J. Hyndman, George Athanasopoulos, “Forecasting: Principles and Practice (3rd ed.),” OTexts, 2021.
6. Edward A. Silver, David F. Pyke, Douglas J. Thomas, “Inventory and Production Management in Supply Chains (4th ed.),” CRC Press, 2016.
7. Guolin Ke et al., “LightGBM: A Highly Efficient Gradient Boosting Decision Tree,” Advances in Neural Information Processing Systems (NeurIPS), 2017.
8. Michael Gilliland, “The Business Forecasting Deal: Exposing Myths, Eliminating Bad Practices, Providing Practical Solutions,” Wiley & SAS Business Series, 2010.
9. Kaggle, “Store Item Demand Forecasting Challenge,” https://www.kaggle.com/competitions/demand-forecasting-kernels-only (truy cập ngày 02/11/2026).

---

## 12. CAM KẾT VỀ HỌC THUẬT VÀ VIỆC SỬ DỤNG CÔNG CỤ AI
Sinh viên cam kết nội dung đề cương và đồ án được thực hiện trung thực, có trích dẫn đầy đủ các nguồn tài liệu đã sử dụng. Trong quá trình nghiên cứu và xây dựng hệ thống, sinh viên có sử dụng công cụ AI (Google Antigravity / Gemini) nhằm hỗ trợ rà soát cấu trúc tài liệu, gợi ý tối ưu mã nguồn kiểm thử và thiết kế kiến trúc phần mềm; toàn bộ dữ liệu thực nghiệm, kết quả huấn luyện mô hình và nội dung báo cáo đều được sinh viên trực tiếp kiểm tra, xác thực và chịu hoàn toàn trách nhiệm về tính chính xác, bản quyền và bảo mật.

---

## 13. XÁC NHẬN

| SINH VIÊN THỰC HIỆN | GIẢNG VIÊN HƯỚNG DẪN |
| :---: | :---: |
| *(Ký và ghi rõ họ tên)* | *(Ký và ghi rõ họ tên)* |
