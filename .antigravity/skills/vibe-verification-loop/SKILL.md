---
name: vibe-verification-loop
description: >-
  Thực thi Kỹ năng Tự kiểm chứng (Verification Skill) qua Chrome DevTools Protocol hoặc bộ mô phỏng, kết hợp Bản đồ Tính năng (Feature Map), Kiểm thử Ẩn danh (Blind Testing) và Vòng lặp Tự động ép đạt 10/10 điểm trước khi hoàn thành. Kích hoạt skill này mỗi khi tạo mới, sửa đổi tính năng, hoặc khi người dùng yêu cầu kiểm chứng / loop 10/10.
---

# Kỹ năng Tự Kiểm Chứng & Vòng Lặp Ẩn Danh 10/10 (`vibe-verification-loop`)

Skill này biến AI từ một công cụ chỉ biết viết code trên mặt chữ thành một hệ thống khép kín: **Tự đọc Feature Map $\rightarrow$ Tự chạy Rào chắn cứng $\rightarrow$ Tự vào Trình duyệt kiểm chứng DOM & Phím tắt $\rightarrow$ Tự chấm điểm Ẩn danh $\rightarrow$ Lặp lại đến khi đạt 10/10**.

---

## Quy trình 5 Bước Bắt Buộc

### Bước 1: Kích hoạt Trạng thái Vòng lặp (Lock Loop State)
Ngay khi bắt đầu kiểm chứng, cập nhật file `.agents/vibe-score.json` với `"loopActive": true` và `"totalScore": 0`. Khi `"loopActive": true` và điểm `< 10`, Hook `Stop` trong `.agents/hooks.json` sẽ **cấm AI dừng lại giữa chừng**.

### Bước 2: Đối chiếu Bản đồ Tính năng (`feature-map.json` & `FEATURE_MAP.md`)
1. Đọc `feature-map.json` tại gốc dự án.
2. Xác định màn hình (`screen`) vừa sửa hoặc thêm mới:
   - `route`: Đường dẫn URL cần mở.
   - `featureDir` & `entryFile`: Vị trí code trong thư mục cô lập.
   - `shortcuts`: Danh sách phím tắt cần bấm thử.
   - `domContract`: `rootSelector` và danh sách `elements` (thẻ DOM / `data-testid`) bắt buộc tồn tại.
3. Nếu tính năng mới chưa có trong `feature-map.json` và `FEATURE_MAP.md`, **cập nhật cả 2 file ngay lập tức**.

### Bước 3: Chạy Rào Chắn Cứng (`vibe-guard.mjs`)
Chạy lệnh kiểm tra tự động ở cửa cuối:
```powershell
node scripts/vibe-guard.mjs
```
- Đảm bảo **0 comment** trong code (`[ZERO-COMMENT]`).
- Đảm bảo **đúng cô lập thư mục**, không import xuyên thủng nội bộ feature khác (`[FEATURE-ISOLATION]`).
- Đảm bảo **tên file/thư mục tự nhiên**, không chứa từ khóa lộ ngữ cảnh như `temp`, `hack`, `v2`, `fix` (`[BLIND-NAMING]`).
- Đảm bảo **vượt qua mọi luật Quy tắc vàng** (`[GOLDEN-RULE]`).

### Bước 4: Tự Kiểm Chứng Thực Tế qua Chrome DevTools Protocol / Bộ Mô Phỏng
Sử dụng bộ công cụ MCP `chrome-devtools` (hoặc Playwright nếu chạy headless CI):
1. **Mở trang**: Dùng `navigate_page` truy cập `http://localhost:3000<route>` (khởi chạy dev server nếu chưa chạy).
2. **Kiểm tra DOM Contract**:
   - Dùng `take_snapshot` hoặc `evaluate_script` để kiểm tra `document.querySelector(rootSelector)` và toàn bộ selector trong `domContract.elements` đều tồn tại và hiển thị (`offsetParent !== null`).
3. **Kiểm tra Phím tắt (`shortcuts`) & Tương tác**:
   - Dùng `press_key` kích hoạt từng tổ hợp phím tắt đã khai báo trong `feature-map.json`.
   - Dùng `click` / `fill` tương tác với luồng chính và xác nhận trạng thái DOM phản hồi đúng.
4. **Kiểm tra Sức khỏe Runtime**:
   - Gọi `list_console_messages`: Bắt buộc **0 Console Error / Uncaught Exception**.
   - Gọi `list_network_requests`: Bắt buộc **0 lỗi 5xx hoặc 4xx ngoài ý muốn**.

### Bước 5: Kiểm Thử Ẩn Danh & Chấm Điểm Vòng Lặp 10/10 (Blind Audit & Loop)
Để tránh thiên kiến xác nhận (Confirmation Bias):
- Kiểm tra dưới góc nhìn "Giám khảo mù" (không dựa vào việc "tôi vừa sửa dòng code X nên chắc chắn nó chạy", mà chỉ dựa vào bằng chứng DOM/Console/Test thực tế và tên thư mục tự nhiên).
- Với tính năng lớn, có thể gọi `invoke_subagent` (`research` hoặc `self`) đóng vai **Blind Evaluator**: Không tiết lộ lịch sử sửa lỗi cho subagent, chỉ đưa `feature-map.json` và yêu cầu subagent chấm điểm khách quan.

#### Bảng Chấm Điểm Cứng (Thang 10 điểm):
| Hạng mục | Điểm tối đa | Điều kiện đạt tuyệt đối |
| :--- | :---: | :--- |
| **1. Rào chắn cứng & Zero-Comment** | `2.0` | `node scripts/vibe-guard.mjs` trả về Exit Code `0` (0 comment, 0 lỗi cô lập). |
| **2. Đồng bộ Feature Map** | `2.0` | Đầy đủ `route`, `featureDir`, `entryFile`, `shortcuts`, `domContract` trong cả `.json` và `.md`. |
| **3. Sức khỏe Runtime (CDP/Simulator)** | `2.0` | Trang mở thành công, 0 lỗi Console, 0 lỗi Network, giao diện không tràn/vỡ. |
| **4. Phím tắt & Luồng Tương tác** | `2.0` | Mọi phím tắt trong `shortcuts` và thao tác chính trên thẻ DOM hoạt động đúng 100%. |
| **5. Kiểm thử Ẩn danh (Blind Audit)** | `2.0` | Tên thư mục/file tự nhiên (giấu bối cảnh), không có code thừa/mock tạm bợ, pass test độc lập. |

#### Quyết định Vòng lặp (The Loop Gate):
- Ghi điểm thực tế vào `.agents/vibe-score.json`.
- **Nếu `totalScore < 10`**:
  - Giữ `"loopActive": true`.
  - **KHÔNG ĐƯỢC DỪNG LẠI HAY HỎI NGƯỜI DÙNG**. Lập tức sửa nguyên nhân làm mất điểm và quay lại **Bước 3 $\rightarrow$ Bước 4 $\rightarrow$ Bước 5**.
- **Chỉ khi `totalScore === 10`**:
  - Cập nhật `.agents/vibe-score.json` với `"totalScore": 10` và `"loopActive": false`.
  - Báo cáo kết quả hoàn tất kèm bảng điểm 10/10 cho người dùng.
