| **TRƯỜNG ĐẠI HỌC ĐẠI NAM** | **CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM** |
| :---: | :---: |
| **KHOA CÔNG NGHỆ THÔNG TIN** | **Độc lập – Tự do – Hạnh phúc** |

---

# ĐỀ CƯƠNG ĐỒ ÁN TỐT NGHIỆP

- **Họ và tên sinh viên:** `............................................................`
- **Mã sinh viên:** `.........................` **Lớp:** `.........................`
- **Địa chỉ:** `....................................................................`
- **E-mail:** `.....................................................................`
- **Ngành:** Công nghệ Thông tin
- **Tên đề tài:** **Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng**
- **Giảng viên hướng dẫn:** `......................................................`

---

## NỘI DUNG ĐỀ CƯƠNG

### 1. Tính cấp thiết của đề tài / Lý do chọn đề tài
Trong hoạt động kinh doanh bán lẻ và quản trị chuỗi cung ứng hiện đại, công tác lập kế hoạch nhập hàng và kiểm soát tồn kho đóng vai trò quyết định đến dòng tiền, doanh thu và mức độ hài lòng của khách hàng. Tuy nhiên, tại nhiều cửa hàng và chuỗi siêu thị vừa và nhỏ hiện nay, việc quyết định **khi nào cần nhập hàng** và **nhập số lượng bao nhiêu** vẫn chủ yếu dựa trên kinh nghiệm cá nhân hoặc phương pháp trung bình đơn giản, chưa khai thác hiệu quả dữ liệu bán hàng lịch sử.

Cách làm thủ công này thường dẫn đến hai hệ quả nghiêm trọng song hành:
1. **Nhập hàng chậm trễ hoặc thiếu hụt**: Không kịp phản ứng trước biến động nhu cầu theo ngày trong tuần, mùa vụ, dịp lễ Tết hoặc các đợt khuyến mãi, dẫn đến tình trạng **đứt hàng (Stock-out)**, mất cơ hội bán hàng và làm giảm uy tín thương hiệu.
2. **Nhập hàng quá mức (Over-ordering)**: Dự phòng cảm tính quá cao so với sức bán thực tế gây **tồn kho quá mức (Overstock)**, làm ứ đọng vốn lưu động, tăng chi phí bảo quản và gia tăng nguy cơ hư hỏng, hết hạn sử dụng đối với nhóm hàng tiêu dùng nhanh (FMCG).

Sự phát triển của Khoa học Dữ liệu và Học máy (Machine Learning) trên dữ liệu chuỗi thời gian cho phép chuyển hóa dữ liệu giao dịch bán hàng lịch sử thành các dự báo định lượng có độ tin cậy cao. Khi kết hợp mô hình dự báo nhu cầu với các bài toán tối ưu tồn kho (Tồn kho an toàn, Điểm đặt hàng lại) và nền tảng Web quản trị trực quan, doanh nghiệp có thể ra quyết định nhập hàng chính xác, minh bạch và kịp thời. Xuất phát từ nhu cầu thực tiễn đó, em lựa chọn đề tài: **"Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng"**.

---

### 2. Mục đích nghiên cứu
Đề tài hướng tới xây dựng một hệ thống phần mềm hoàn chỉnh, kết hợp giữa **phân tích dữ liệu/học máy dự báo nhu cầu** và **hỗ trợ ra quyết định nhập hàng**, nhằm giải quyết các mục tiêu cụ thể sau:
1. **Phân tích lịch sử bán hàng và phân loại danh mục hàng hóa**: Thống kê các mặt hàng bán chạy, xác định xu hướng và tự động phân nhóm danh mục theo ma trận **ABC-XYZ** (dựa trên đóng góp doanh thu Pareto và hệ số biến thiên nhu cầu $CV$).
2. **Xây dựng quy trình tiền xử lý dữ liệu và tạo đặc trưng chuẩn hóa**: Làm sạch dữ liệu giao dịch, áp dụng dịch chuyển thời gian bảo toàn chu kỳ thứ trong tuần ($\Delta t \equiv 0 \pmod 7$), bản địa hóa danh mục sản phẩm siêu thị Việt Nam cùng các thuộc tính quản lý kho ERP (giá vốn, giá bán, thời gian giao hàng nhà cung cấp, tồn kho hiện tại), và thiết kế bảng đặc trưng chống rò rỉ dữ liệu (Zero Data Leakage).
3. **Huấn luyện, đối sánh và đánh giá đa mô hình dự báo**: Thiết lập hệ thống đánh giá (Benchmark) 3 tầng mô hình từ cơ sở đến học máy (*Seasonal Moving Average* $\to$ *Holt-Winters Exponential Smoothing* $\to$ *LightGBM* kèm khoảng dự báo tin cậy $P_{10} - P_{90}$) bằng kiểm định trượt theo thời gian (Walk-Forward Validation) và các chỉ số `WMAPE`, `MAE`, `RMSE`, `Forecast Bias`.
4. **Chuyển hóa kết quả dự báo thành quyết định nhập hàng**: Tự động tính toán **Tồn kho an toàn ($SS$)**, **Điểm đặt hàng lại ($ROP$)** để xác định *khi nào cần nhập*, và **Số lượng đề xuất đặt hàng ($ROQ$)** để xác định *nhập bao nhiêu*, đồng thời cho phép người lập kế hoạch điều chỉnh và đo lường giá trị gia tăng (*Forecast Value Added – FVA*).
5. **Xây dựng ứng dụng Web trực quan**: Cung cấp giao diện quản trị hiển thị biểu đồ chuỗi thời gian, ma trận ABC-XYZ, cảnh báo đứt hàng/tồn kho quá mức và quy trình duyệt đề xuất nhập hàng.

---

### 3. Phạm vi nghiên cứu
- **Phạm vi nghiệp vụ**: Tập trung vào bài toán bán lẻ hàng tiêu dùng nhanh (FMCG) tại chuỗi siêu thị gồm $3$ nhóm ngành hàng chủ lực (*Thực phẩm khô, Đồ uống, Hóa mỹ phẩm*), xử lý bài toán từ khâu phân tích dữ liệu bán hàng theo ngày đến khâu đề xuất đơn đặt hàng lại. Không đi sâu vào nghiệp vụ kế toán tài chính, vận tải định tuyến xe giao hàng (VRP) hay quản lý nhân sự.
- **Phạm vi dữ liệu thực nghiệm**: Sử dụng bộ dữ liệu bán lẻ chuẩn quốc tế (*Kaggle Store Item Demand Forecasting*, quy mô $10$ cửa hàng $\times 50$ mặt hàng $\times 5$ năm = $913.000$ bản ghi theo ngày), được bản địa hóa sang ngữ cảnh siêu thị Việt Nam và dịch chuyển mốc thời gian về giai đoạn hiện tại (`2024` trở đi) cùng các thuộc tính kho vận giả lập có cơ sở toán học.
- **Phạm vi công nghệ**:
  - Ngôn ngữ & AI/ML: Python 3.12, Pandas, NumPy, PyArrow (Parquet), Scikit-learn, Statsmodels, LightGBM.
  - Kiến trúc Backend & Tác vụ ngầm: FastAPI, Pydantic, Async Worker, PostgreSQL (hoặc lưu trữ Parquet đồng bộ).
  - Giao diện Web: React / Next.js kết hợp Tailwind CSS.
  - Công cụ kiểm thử & đóng gói: Pytest, Docker / môi trường Local.

---

### 4. Phương pháp nghiên cứu
1. **Phương pháp nghiên cứu tài liệu và lý thuyết**: Tìm hiểu tài liệu học thuật và chuẩn nghiệp vụ chuỗi cung ứng về ma trận phân loại ABC-XYZ, các mô hình dự báo chuỗi thời gian (Exponential Smoothing, Gradient Boosted Decision Trees), kiểm định Walk-Forward và công thức quản trị tồn kho ngẫu nhiên ($SS, ROP, ROQ$).
2. **Phương pháp thu thập, làm giàu và mô phỏng dữ liệu**: Áp dụng quy tắc dịch chuyển thời gian chia hết cho $7$ để giữ nguyên chu kỳ cuối tuần, tổng hợp các thuộc tính kinh tế/kho vận (giá vốn theo biên lợi nhuận, thời gian giao hàng theo phân phối chuẩn/Gamma).
3. **Phương pháp thực nghiệm và đối sánh mô hình (Benchmarking)**: Chia tập huấn luyện – kiểm thử theo cửa sổ trượt thời gian (Sliding Window Walk-Forward) nhằm ngăn chặn tuyệt đối rò rỉ dữ liệu tương lai; so sánh định lượng giữa các tầng mô hình trên cùng tập chỉ số `WMAPE`, `MAE`, `RMSE` và `Forecast Bias` để lựa chọn mô hình tối ưu (`Champion Model`) cho từng mặt hàng.
4. **Phương pháp phát triển phần mềm lặp và kiểm thử tự động**: Xây dựng hệ thống theo kiến trúc cô lập tính năng (Feature-Isolated Architecture), triển khai theo từng giai đoạn (Sprint) và kiểm chứng bằng bộ test tự động (`pytest`) cùng kịch bản kiểm thử đầu cuối.

---

### 5. Kết cấu của đồ án
Ngoài phần Mở đầu, Kết luận và Tài liệu tham khảo, nội dung chính của đồ án được tổ chức thành **3 chương**:

#### Chương 1: Cơ sở lý thuyết và Tổng quan bài toán
- **1.1. Tổng quan về bài toán dự báo nhu cầu và quản trị tồn kho**
  - **1.1.1.** Hiện trạng bài toán nhập hàng trong ngành bán lẻ và các rủi ro đứt hàng, tồn kho quá mức
  - **1.1.2.** Khái niệm và vai trò của hệ thống dự báo nhu cầu dựa trên dữ liệu bán hàng
  - **1.1.3.** Quy trình tổng quát từ dữ liệu bán hàng đến quyết định đặt hàng lại
- **1.2. Cơ sở lý thuyết về phân loại hàng hóa và tối ưu tồn kho**
  - **1.2.1.** Phương pháp phân tích ma trận ABC (Pareto doanh thu) và XYZ (Hệ số biến thiên $CV$)
  - **1.2.2.** Mô hình tính Tồn kho an toàn ($SS$), Điểm đặt hàng lại ($ROP$) và Số lượng đặt hàng đề xuất ($ROQ$)
  - **1.2.3.** Quy trình Human-in-the-Loop và chỉ số đánh giá giá trị gia tăng dự báo ($FVA$)
- **1.3. Cơ sở lý thuyết về học máy dự báo chuỗi thời gian và hệ thống đánh giá**
  - **1.3.1.** Phương pháp Baseline (Seasonal Moving Average) và Thống kê cổ điển (Holt-Winters ETS)
  - **1.3.2.** Mô hình Học máy đa chuỗi LightGBM và hồi quy phân vị (Quantile Regression $P_{10}, P_{50}, P_{90}$)
  - **1.3.3.** Chiến lược kiểm định Walk-Forward Validation và các chỉ số đo lường (`WMAPE`, `MAE`, `RMSE`, `Forecast Bias`)

#### Chương 2: Phân tích, Thiết kế Hệ thống và Quy trình Xử lý Dữ liệu
- **2.1. Phân tích yêu cầu và mô hình hóa nghiệp vụ hệ thống**
  - **2.1.1.** Xác định các tác nhân (Demand Planner, Supply Chain Manager, Admin, AI Worker) và biểu đồ Use Case tổng quát
  - **2.1.2.** Đặc tả yêu cầu chức năng và phi chức năng
- **2.2. Thiết kế quy trình xử lý dữ liệu và pipeline học máy**
  - **2.2.1.** Quy trình làm sạch, dịch chuyển thời gian bảo toàn thứ trong tuần ($\Delta t \equiv 0 \pmod 7$) và bản địa hóa $50$ mã SKU siêu thị Việt Nam
  - **2.2.2.** Thiết kế bộ đặc trưng (Feature Engineering) chống rò rỉ dữ liệu và lịch sự kiện/lễ Tết
  - **2.2.3.** Quy trình phân nhóm ABC-XYZ, đối sánh 3 tầng mô hình và chuyển hóa kết quả sang $SS, ROP, ROQ$
- **2.3. Thiết kế kiến trúc phần mềm, cơ sở dữ liệu và giao diện**
  - **2.3.1.** Kiến trúc tổng thể tách biệt API Backend – AI Worker bất đồng bộ và cấu trúc thư mục cô lập tính năng
  - **2.3.2.** Thiết kế lược đồ cơ sở dữ liệu quan hệ (ERD) và chiến lược đánh chỉ mục (Indexing)
  - **2.3.3.** Thiết kế đặc tả giao tiếp API (API Contracts) và bản đồ màn hình giao diện (Sitemap)

#### Chương 3: Cài đặt Hệ thống, Thực nghiệm và Đánh giá Kết quả
- **3.1. Cài đặt môi trường, Data Pipeline và Lõi Học máy**
  - **3.1.1.** Cấu hình môi trường thực nghiệm và cài đặt module chuẩn bị, làm giàu dữ liệu
  - **3.1.2.** Cài đặt module phân loại ABC-XYZ, Feature Engineering và huấn luyện 3 tầng mô hình dự báo
  - **3.1.3.** Cài đặt dịch vụ Backend API bất đồng bộ và động cơ tính toán kế hoạch nhập hàng
- **3.2. Xây dựng giao diện Web quản trị và luồng tương tác người dùng**
  - **3.2.1.** Màn hình tổng quan KPI, thống kê mặt hàng bán chạy và ma trận nhiệt ABC-XYZ
  - **3.2.2.** Màn hình biểu đồ dự báo ($P_{10} - P_{90}$), điều chỉnh tay (HITL) và phê duyệt đề xuất nhập hàng
- **3.3. Kết quả thực nghiệm, kiểm thử và đánh giá hệ thống**
  - **3.3.1.** Kết quả thực nghiệm đối sánh 3 tầng mô hình trên tập dữ liệu bán hàng và phân tích sai số
  - **3.3.2.** Đánh giá hiệu quả gợi ý đặt hàng lại và kết quả kiểm thử tự động toàn hệ thống
  - **3.3.3.** Kết luận hướng phát triển trong tương lai

---

### 6. Kế hoạch chi tiết thực hiện đồ án tốt nghiệp

| Giai đoạn | Thời gian dự kiến | Nội dung công việc chính | Sản phẩm đầu ra (Deliverables) |
| :--- | :---: | :--- | :--- |
| **Tuần 1 – 2** | `.../...` – `.../...` | Khảo sát bài toán, nghiên cứu lý thuyết dự báo chuỗi thời gian, ABC-XYZ, công thức $SS/ROP/ROQ$; thiết kế kiến trúc hệ thống, ERD, Sitemap và hoàn thiện đề cương. | Tài liệu Đề cương, `ARCHITECTURE.md`, `SITEMAP.md`, `SHEETMAP.md`. |
| **Tuần 3 – 4** | `.../...` – `.../...` | Xây dựng Data Pipeline (làm sạch dữ liệu Kaggle, dịch chuyển thời gian Modulo-7, bản địa hóa $50$ SKU Việt Nam, sinh thuộc tính kho ERP) và viết bộ test dữ liệu. | Module `data-preparation`, tệp Parquet chuẩn hóa và bộ kiểm thử dữ liệu. |
| **Tuần 5 – 7** | `.../...` – `.../...` | Cài đặt động cơ phân loại ABC-XYZ, Feature Engineering chống rò rỉ dữ liệu, triển khai và đối sánh 3 tầng mô hình (*Moving Average*, *Holt-Winters*, *LightGBM*) theo Walk-Forward Validation. | Module `catalog-classification`, `demand-forecasting` và bảng kết quả Benchmark `WMAPE`/`Bias`. |
| **Tuần 8 – 9** | `.../...` – `.../...` | Cài đặt động cơ tính $SS, ROP, ROQ$, luồng Human-in-the-Loop ($FVA$) và hệ thống Backend API bất đồng bộ. | Hệ thống REST API, Async AI Worker và kết nối CSDL. |
| **Tuần 10 – 12** | `.../...` – `.../...` | Xây dựng giao diện Web Dashboard (6 màn hình: Tổng quan, ABC-XYZ, Studio Dự báo, Cảnh báo Tồn kho, Duyệt Đơn nhập hàng, Giám sát Pipeline). | Ứng dụng Web hoàn chỉnh chạy trên Docker/Local. |
| **Tuần 13 – 14** | `.../...` – `.../...` | Kiểm thử tích hợp toàn hệ thống (E2E), rà soát số liệu thực nghiệm, viết quyển báo cáo đồ án tốt nghiệp và chuẩn bị slide bảo vệ. | Quyển báo cáo Đồ án hoàn chỉnh, mã nguồn sạch và kịch bản Demo bảo vệ. |

---

| **Ý kiến giảng viên hướng dẫn** *(Ký và ghi rõ họ tên)* | **Hà Nội, ngày …… tháng …… năm 202…** <br/> **Sinh viên thực hiện** *(Ký và ghi rõ họ tên)* |
| :---: | :---: |
| <br/><br/><br/> | <br/><br/><br/> |
