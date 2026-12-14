# KỊCH BẢN DEMO & BẢO VỆ ĐỒ ÁN TỐT NGHIỆP (DEFENSE SCRIPT)

**Đề tài:** Xây dựng hệ thống dự báo nhu cầu hàng hóa dựa trên dữ liệu bán hàng  
**Thời lượng demo dự kiến:** 7 – 10 phút (3 Bước thực chiến trên Web Dashboard kết nối AI Engine trực tiếp)

---

## CHUẨN BỊ TRƯỚC BUỔI BẢO VỆ
1. Khởi chạy hệ thống bằng 1 lệnh trên Local:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/start-local.ps1
   ```
   Hoặc qua Docker Compose:
   ```powershell
   docker compose up --build -d
   ```
2. Mở trình duyệt tại `http://localhost:3000` (dữ liệu đã nạp sẵn 913.000 bản ghi lịch sử, 500 chuỗi SKU-Kho, CSDL SQLite WAL).

---

## BƯỚC 1 — TỔNG QUAN ĐIỀU HÀNH & GIÁ TRỊ KINH DOANH (`/`) — 2 PHÚT
- **Thao tác:** Mở màn hình `/` (`Alt+1`).
- **Điểm nhấn trình bày trước Hội đồng:**
  1. **Bài toán thực tế:** Hàng hóa chuỗi bán lẻ FMCG (`50` mã SKU Việt Nam tại `10` cửa hàng, tổng doanh thu lịch sử `716,51 tỷ đồng`). Nếu nhập cảm tính (`SMA-7D`), tỷ lệ đứt hàng lên tới **`16,76%`** (`2.514` ngày-SKU).
  2. **Chứng minh hiệu quả 3 tầng mô hình:** Bảng đối sánh Walk-Forward 4 Folds (`28.000` quan sát) cho thấy **LightGBM Global** đạt **WMAPE `10,25%`** (giảm mạnh so với Baseline `SMA` `13,87%` và thống kê `Holt-Winters` `11,87%`), thắng **`472/500`** chuỗi và có sai số lệch **Bias chỉ `+0,45%`**.
  3. **Chứng minh hiệu quả chính sách tồn kho & FVA:** Khi áp dụng mô hình **Stochastic ROP + Safety Stock**, tỷ lệ đứt hàng giảm **`98,99%`** (chỉ còn `0,17%`), Unit Fill Rate đạt **`99,95%`**, số ngày tồn kho trung bình (`DoS`) ở mức khỏe mạnh **`5,40 ngày`**.

---

## BƯỚC 2 — MA TRẬN ABC-XYZ & DỰ BÁO AI + HUMAN-IN-THE-LOOP (`/catalog` $\rightarrow$ `/forecasting`) — 3 PHÚT
- **Thao tác:**
  1. Bấm phím tắt **`Alt+2`** chuyển sang **Ma trận ABC-XYZ (`/catalog`)**.
  2. Nhấp vào ô **`AX`** (`180` cặp SKU-Kho chủ lực) rồi bấm **`Ctrl+F`** tìm `SKU-` để lọc nhanh nhóm hàng mang lại 80% doanh thu.
  3. Bấm trực tiếp vào một mã SKU để chuyển sang **Studio Dự báo & HITL (`/forecasting`)**.
- **Điểm nhấn trình bày:**
  1. **Biểu đồ Fan Chart (`P10–P50–P90`):** Giải thích hệ thống không chỉ đưa ra dự báo điểm (`P50`) mà còn định lượng bất định (`P10–P90`) phục vụ tính tồn kho an toàn.
  2. **Can thiệp Human-in-the-Loop (`Alt+E`):** Nhập thử mức điều chỉnh tăng nhu cầu cho sự kiện khuyến mãi cuối tuần. Chỉ ra cơ chế **Guardrail cảnh báo lệch `>25%`**, bắt buộc chọn `ReasonCode` và **tự động tính lại tức thời `ROP`, `Safety Stock` và `ROQ`** kèm lưu vết để chấm điểm **`FVA`** (`+0,47%` khi chỉnh có cơ sở vs `-4,60%` khi chỉnh cảm tính `+12%`).

---

## BƯỚC 3 — TỐI ƯU TỒN KHO WHAT-IF, PHÊ DUYỆT ĐƠN & PIPELINE BẤT ĐỒNG BỘ (`/replenishment` $\rightarrow$ `/requisitions` $\rightarrow$ `/operations`) — 3 PHÚT
- **Thao tác:**
  1. Bấm **`Alt+4`** sang **`/replenishment`**: Bật thanh trượt **What-If Service Level (`90%` $\leftrightarrow$ `99%`)** để Hội đồng thấy hệ thống tính trực tiếp số vốn cần chuẩn bị thay đổi tương ứng (`83,0 tr đ` $\leftrightarrow$ `14,8 tr đ` ở `95%`) mà không làm thay đổi dữ liệu gốc trước khi chốt đơn.
  2. Bấm **`Alt+G`** hoặc qua **`Alt+5`** sang **Quản lý Đơn nhập (`/requisitions`)**: Chọn một đơn `PR-20261031-001` đã gom theo Nhà cung cấp, kiểm tra bội số **Case Pack** và **MOQ**, bấm **Xuất CSV** hoặc **Duyệt đơn (`Alt+A`)**.
  3. Bấm **`Alt+6`** sang **Vận hành Pipeline (`/operations`)**: Minh họa kiến trúc **Async Worker (`202 Accepted` + Polling)** giúp chạy huấn luyện AI ngầm không làm treo giao diện người dùng.

---

## CÂU HỎI PHẢN BIỆN THƯỜNG GẶP & GỢI Ý TRẢ LỜI
1. **Tại sao phải dịch chuyển thời gian theo `Mod 7` ($\Delta t = 4.018$ ngày)?**
   - Để đưa chuỗi dữ liệu về khung thời gian hiện hành (`2024–2028`) mà vẫn **bảo toàn 100% chu kỳ ngày trong tuần** (Thứ Hai $\rightarrow$ Thứ Hai, cuối tuần $\rightarrow$ cuối tuần), không làm méo tính mùa vụ tuần của bán lẻ FMCG.
2. **Hệ thống xử lý chống rò rỉ dữ liệu (Data Leakage) như thế nào?**
   - Mọi đặc trưng trễ (`lag_7..364`) và cửa sổ trượt (`rolling_mean/std`) đều dịch lùi qua mốc cắt $t_0$; toàn bộ bảng phân hạng ABC-XYZ và kiểm định Walk-Forward 4 Folds đều tính độc lập trên phần lịch sử $\le t_0$. Đã chứng minh bằng unit test `test_zero_data_leakage_future_mutation_invariance`.
3. **Nếu con người chỉnh tay dự báo sai thì hệ thống kiểm soát ra sao?**
   - Qua cơ chế **Guardrail + FVA (`Forecast Value Added = WMAPE_AI - WMAPE_Consensus`)**: mọi chỉnh sửa đều gắn mã lý do và lưu `Audit Trail`, giúp Quản lý đánh giá được chỉnh sửa nào giúp giảm sai số (`POSITIVE_VALUE_ADDED`) và chỉnh sửa nào gây nhiễu (`DESTRUCTIVE_OVERRIDE`).
4. **Sản phẩm mới chưa có lịch sử bán 30 ngày thì tính `Safety Stock` thế nào?**
   - Áp dụng **giao thức Cold-Start Bayesian Shrinkage 3 giai đoạn**: kế thừa hệ số biến thiên sai số cùng ngành hàng nhân đệm $\kappa = 1{,}25$ và hội tụ dần về sai số riêng của SKU theo trọng số $w_n = \min(1, n/30)$.
