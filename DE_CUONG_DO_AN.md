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

Sự phát triển của Khoa học Dữ liệu và Học máy (Machine Learning) trên dữ liệu chuỗi thời gian cho phép chuyển hóa dữ liệu giao dịch bán hàng lịch sử thành các dự báo định lượng có độ tin cậy cao. Khi kết hợp mô hình dự báo nhu cầu với bài toán tối ưu tồn kho (Tồn kho an toàn, Điểm đặt hàng lại, Lượng đặt hàng đề xuất) và nền tảng Web quản trị trực quan, doanh nghiệp có thể ra quyết định nhập hàng chính xác, minh bạch và kịp thời. Xuất phát từ nhu cầu thực tiễn đó, em lựa chọn đề tài: **"Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng"**.

---

### 2. Mục đích nghiên cứu
Đề tài hướng tới xây dựng một hệ thống phần mềm hoàn chỉnh, kết hợp giữa **phân tích dữ liệu/học máy dự báo nhu cầu** và **hỗ trợ ra quyết định nhập hàng**, nhằm giải quyết các mục tiêu cụ thể sau:
1. **Phân tích lịch sử bán hàng và phân loại danh mục hàng hóa**: Thống kê các mặt hàng bán chạy, xác định xu hướng tiêu thụ và tự động phân nhóm danh mục theo ma trận **ABC-XYZ** (dựa trên đóng góp doanh thu Pareto và hệ số biến thiên nhu cầu $CV$).
2. **Xây dựng quy trình tiền xử lý dữ liệu và tạo đặc trưng chuẩn hóa**: Làm sạch dữ liệu giao dịch, áp dụng dịch chuyển thời gian bảo toàn chu kỳ thứ trong tuần ($\Delta t \equiv 0 \pmod 7$), bản địa hóa danh mục sản phẩm siêu thị Việt Nam kèm các thuộc tính kho vận (giá vốn, giá bán, thời gian giao hàng nhà cung cấp, tồn kho hiện tại) và thiết kế bộ đặc trưng chống rò rỉ dữ liệu (Zero Data Leakage).
3. **Huấn luyện, đối sánh và đánh giá đa mô hình dự báo**: Thiết lập hệ thống đối sánh (Benchmark) 3 tầng mô hình từ cơ sở đến học máy (*Seasonal Moving Average* $\to$ *Holt-Winters Exponential Smoothing* $\to$ *LightGBM* kèm khoảng dự báo tin cậy $P_{10} - P_{90}$) bằng kiểm định trượt theo thời gian (Walk-Forward Validation) và các chỉ số `WMAPE`, `MAE`, `RMSE`, `Forecast Bias`.
4. **Chuyển hóa kết quả dự báo thành quyết định nhập hàng**: Tự động tính toán **Tồn kho an toàn ($SS$)**, **Điểm đặt hàng lại ($ROP$)** để xác định *khi nào cần nhập*, và **Số lượng đề xuất đặt hàng ($ROQ$)** để xác định *nhập bao nhiêu*, đồng thời cho phép người lập kế hoạch điều chỉnh và đo lường giá trị gia tăng (*Forecast Value Added – FVA*).
5. **Xây dựng ứng dụng Web quản trị trực quan**: Cung cấp giao diện hiển thị biểu đồ chuỗi thời gian, ma trận ABC-XYZ, cảnh báo đứt hàng/tồn kho quá mức và quy trình duyệt phiếu đề xuất nhập hàng.

---

### 3. Phạm vi nghiên cứu & Cơ sở mô phỏng dữ liệu
- **Phạm vi nghiệp vụ**: Tập trung vào bài toán bán lẻ hàng tiêu dùng nhanh (FMCG) tại chuỗi siêu thị gồm $3$ nhóm ngành hàng chủ lực (*Thực phẩm khô, Đồ uống, Hóa mỹ phẩm*), xử lý xuyên suốt từ khâu phân tích dữ liệu bán hàng theo ngày đến khâu lập và duyệt phiếu đề xuất đặt hàng lại. Không đi sâu vào nghiệp vụ kế toán tài chính, định tuyến vận tải hay quản lý nhân sự.
- **Phạm vi dữ liệu thực nghiệm**: Sử dụng bộ dữ liệu bán lẻ chuẩn quốc tế (*Kaggle Store Item Demand Forecasting*, quy mô $10$ cửa hàng $\times 50$ mặt hàng $\times 5$ năm = $913.000$ bản ghi theo ngày), được bản địa hóa sang $50$ mã SKU siêu thị Việt Nam và dịch chuyển mốc thời gian về giai đoạn hiện tại (`2024` trở đi).
- **Nguyên tắc và giả định mô phỏng thuộc tính kho vận & mùa vụ**:
  - *Giá bán & Giá vốn (`Selling_Price`, `Unit_Cost`)*: Giá bán lẻ niêm yết được tham chiếu theo mặt bằng giá siêu thị Việt Nam (VNĐ); giá vốn được xác định dựa trên giả định biên lợi nhuận gộp mục tiêu theo đặc thù từng ngành hàng ($18\% - 28\%$), luôn đảm bảo bất biến kinh tế $0 < \text{Unit\_Cost} < \text{Selling\_Price}$.
  - *Thời gian giao hàng (`Supplier_Lead_Time_Days`)*: Lấy mẫu theo phân phối chuẩn quanh thời gian giao hàng trung bình và độ lệch chuẩn đặc thù của từng nhà cung cấp FMCG (nội thành $2.0 \pm 0.5$ ngày, khu vực $3.0 - 5.0 \pm 0.8 - 1.2$ ngày), cắt cận dưới $\ge 1.0$ ngày.
  - *Tồn kho hiện tại (`Current_Stock`)*: Mô phỏng dựa trên nhu cầu tiêu thụ trung bình ngày của từng cặp `(cửa hàng, SKU)` nhân với số ngày tồn kho mục tiêu (`Days of Supply` $\in [5, 18]$ ngày) kết hợp nhiễu ngẫu nhiên không âm.
  - *Xử lý mùa vụ, lễ Tết và khuyến mãi trên dữ liệu gốc*: Thực hiện dịch chuyển ngày theo bội số của $7$ ($\Delta t = 4018 \equiv 0 \pmod 7$) để bảo toàn nguyên vẹn chu kỳ mua sắm theo thứ trong tuần và chu kỳ mùa vụ năm của tập dữ liệu gốc; đồng thời tích hợp bộ lịch sự kiện Việt Nam (Tết Nguyên Đán Âm lịch, Giỗ Tổ, 30/4–1/5, Quốc Khánh 2/9, Trung Thu, chu kỳ nhận lương Payday) thành các đặc trưng lịch phục vụ mô hình AI học quy luật tăng giảm nhu cầu.
- **Phạm vi công nghệ**: Python 3.12 (Pandas, NumPy, PyArrow, Scikit-learn, Statsmodels, LightGBM), FastAPI + Async Worker, PostgreSQL / Parquet, React / Next.js + Tailwind CSS, Pytest và Docker.

---

### 4. Phương pháp nghiên cứu
1. **Phương pháp nghiên cứu tài liệu và lý thuyết**: Nghiên cứu ma trận phân loại ABC-XYZ, các mô hình dự báo chuỗi thời gian (Exponential Smoothing, Gradient Boosted Decision Trees), kiểm định Walk-Forward và công thức quản trị tồn kho ngẫu nhiên ($SS, ROP, ROQ, FVA$).
2. **Phương pháp thu thập, làm giàu và mô phỏng dữ liệu**: Áp dụng dịch chuyển thời gian chia hết cho $7$ để giữ nguyên chu kỳ cuối tuần, tổng hợp các thuộc tính kinh tế/kho vận có ràng buộc toán học và mã hóa lịch sự kiện Việt Nam.
3. **Phương pháp thực nghiệm và đối sánh mô hình (Benchmarking)**: Chia tập huấn luyện – kiểm thử theo cửa sổ trượt thời gian (Sliding Window Walk-Forward) nhằm ngăn chặn tuyệt đối rò rỉ dữ liệu; đối sánh định lượng các tầng mô hình trên bộ chỉ số dự báo (`WMAPE`, `MAE`, `RMSE`, `Forecast Bias`) và đánh giá tác động lên bài toán tồn kho (giảm rủi ro đứt hàng, tối ưu số ngày tồn kho và chỉ số `FVA`).
4. **Phương pháp phát triển phần mềm và kiểm thử tự động**: Xây dựng theo kiến trúc cô lập tính năng (Feature-Isolated Architecture), triển khai theo từng Sprint và kiểm chứng bằng bộ test tự động (`pytest`).

---

### 5. Kết cấu của đồ án
Ngoài phần Mở đầu, Kết luận và Tài liệu tham khảo, nội dung chính của đồ án được tổ chức thành **3 chương** cân đối giữa lý thuyết, thiết kế và thực nghiệm:

#### Chương 1: Cơ sở lý thuyết và Tổng quan bài toán
- **1.1.** Tổng quan bài toán dự báo nhu cầu và quản trị tồn kho bán lẻ (FMCG)
- **1.2.** Phân loại danh mục (ABC-XYZ) và chính sách quản trị tồn kho (SS, ROP, ROQ, FVA)
- **1.3.** Mô hình dự báo chuỗi thời gian (SMA, Holt-Winters, LightGBM) và độ đo đánh giá

#### Chương 2: Phân tích và Thiết kế Hệ thống
- **2.1.** Khảo sát bài toán, phân tích yêu cầu và tác nhân/use case
- **2.2.** Quy trình tiền xử lý dữ liệu, dịch chuyển thời gian (Mod 7), bản địa hóa 50 SKU và tạo đặc trưng
- **2.3.** Thiết kế thuật toán dự báo, phân loại và lập kế hoạch nhập hàng (SS, ROP, ROQ, FVA)
- **2.4.** Thiết kế kiến trúc hệ thống, cơ sở dữ liệu, API và giao diện Web

#### Chương 3: Cài đặt Hệ thống, Thực nghiệm và Đánh giá
- **3.1.** Cài đặt môi trường, Data Pipeline và các module lõi (ABC-XYZ, Dự báo, Tối ưu tồn kho)
- **3.2.** Xây dựng Backend API bất đồng bộ và giao diện Web quản trị (HITL, duyệt đơn)
- **3.3.** Thực nghiệm, đối sánh mô hình và đánh giá hiệu quả đề xuất đặt hàng *(WMAPE, MAE, RMSE, Bias; tỷ lệ giảm đứt hàng, số ngày tồn kho DoS và chỉ số FVA)*
- **3.4.** Kiểm thử hệ thống, đánh giá hạn chế và hướng phát triển

---

### 6. Kế hoạch chi tiết thực hiện đồ án tốt nghiệp

| Giai đoạn | Thời gian dự kiến | Nội dung công việc chính | Sản phẩm đầu ra (Deliverables) |
| :--- | :---: | :--- | :--- |
| **Tuần 1 – 2** | `19/10/2026 – 01/11/2026` | Khảo sát bài toán, nghiên cứu lý thuyết dự báo chuỗi thời gian, ABC-XYZ, công thức $SS/ROP/ROQ$; thiết kế kiến trúc, ERD, Sitemap và hoàn thiện đề cương. | Đề cương đồ án (`DE_CUONG_DO_AN.md`), tài liệu kiến trúc (`ARCHITECTURE.md`, `SITEMAP.md`, `SHEETMAP.md`, `FEATURE_MAP.md`). |
| **Tuần 3 – 4** | `02/11/2026 – 15/11/2026` | Xây dựng Data Pipeline (làm sạch dữ liệu Kaggle, dịch chuyển thời gian Mod 7, bản địa hóa $50$ SKU Việt Nam, mô phỏng thuộc tính kho) và viết bộ test dữ liệu. | Module `data-preparation`, tệp Parquet chuẩn hóa và bộ kiểm thử tự động (`27` test cases). |
| **Tuần 5 – 7** | `16/11/2026 – 06/12/2026` | Cài đặt động cơ phân loại ABC-XYZ, Feature Engineering chống rò rỉ dữ liệu, triển khai và đối sánh 3 tầng mô hình (*SMA*, *Holt-Winters*, *LightGBM*) theo Walk-Forward Validation. | Module `catalog-classification`, `demand-forecasting`, bảng Benchmark `WMAPE`/`Bias` và bộ kiểm thử dự báo. |
| **Tuần 8 – 9** | `07/12/2026 – 20/12/2026` | Cài đặt động cơ tính $SS, ROP, ROQ$, luồng Human-in-the-Loop ($FVA$) và hệ thống Backend API bất đồng bộ. | Hệ thống REST API, Async AI Worker và kết nối CSDL. |
| **Tuần 10 – 12** | `21/12/2026 – 10/01/2027` | Xây dựng giao diện Web Dashboard (6 màn hình: Tổng quan, ABC-XYZ, Studio Dự báo, Cảnh báo Tồn kho, Duyệt Đơn nhập hàng, Giám sát Pipeline). | Ứng dụng Web hoàn chỉnh chạy trên Docker/Local. |
| **Tuần 13 – 14** | `11/01/2027 – 24/01/2027` | Kiểm thử tích hợp toàn hệ thống (E2E), thực nghiệm đánh giá hiệu quả tồn kho, hoàn thiện quyển báo cáo đồ án tốt nghiệp và chuẩn bị slide bảo vệ. | Quyển báo cáo Đồ án hoàn chỉnh, mã nguồn sạch và kịch bản Demo bảo vệ. |

---

| **Ý kiến giảng viên hướng dẫn** *(Ký và ghi rõ họ tên)* | **Hà Nội, ngày …… tháng …… năm 202…** <br/> **Sinh viên thực hiện** *(Ký và ghi rõ họ tên)* |
| :---: | :---: |
| <br/><br/><br/> | <br/><br/><br/> |
