# HỆ THỐNG KIỂM SOÁT VIBE CODING & CHỐNG KIẾN TRÚC TỰ PHÁT (ANTI-ORGANIC ARCHITECTURE)

Tài liệu này là **Rào chắn mềm Toàn cục (Global Soft Guardrail)** áp dụng bắt buộc cho mọi phiên làm việc của AI Agent. Mục tiêu tối thượng là ngăn chặn **Organic Architecture** (kiến trúc tự phát, chắp vá, hỗn loạn và chồng chéo sau nhiều vòng chạy) thông qua hệ thống kiểm soát 2 tầng, cô lập tính năng, cấm comment, bản đồ tính năng và vòng lặp tự kiểm chứng 10/10.

---

## 1. HỆ THỐNG KIỂM SOÁT 2 TẦNG & QUY TẮC VÀNG (THE GOLDEN RULE)

### 1.1. Hai tầng bảo vệ
1. **Tầng 1 — Rào chắn mềm (Soft Guardrails)**:
   - Bao gồm các chỉ dẫn trong Prompt, `GEMINI.md`, `AGENTS.md`, `FEATURE_MAP.md`, và Style Guide.
   - Định hướng tư duy thiết kế của AI ngay từ lúc lập kế hoạch và viết code.
2. **Tầng 2 — Rào chắn cứng (Hard Guardrails)**:
   - Bao gồm hệ thống kiểm tra tự động: `scripts/vibe-guard.mjs`, Antigravity Lifecycle Hooks (`.agents/hooks.json`), Linter, và Git Pre-commit / CI Gate đứng chặn ở cửa cuối.
   - Không một dòng code nào được phép coi là "hoàn thành" nếu Rào chắn cứng báo lỗi (Exit Code != 0).

### 1.2. Quy tắc Vàng (The Golden Rule)
> **"Nhắc AI lần 1 có thể dùng Prompt. Nhắc đến lần thứ 2 thì BẮT BUỘC biến nó thành Luật Chặn Tự Động của hệ thống."**

- **Khi người dùng nhắc nhở lần 1**: Sửa lỗi trong code và ghi chú rút kinh nghiệm vào `AGENTS.md` (Rào chắn mềm).
- **Khi người dùng phải nhắc lại lần 2 về cùng một loại lỗi / hành vi**:
  1. **DỪNG NGAY** việc sửa code thủ công đơn thuần.
  2. Kích hoạt kỹ năng `vibe-golden-rule`: Viết ngay một quy tắc kiểm tra tự động (Regex / AST / Path rule) vào `.agents/guardrails.json` hoặc `scripts/vibe-guard.mjs` (hoặc cấu hình ESLint/Linter).
  3. Chạy thử Rào chắn cứng để chứng minh rằng lỗi vừa bị nhắc **bị chặn tự động ở cửa cuối**, sau đó mới sửa code để vượt qua rào chắn đó.

---

## 2. LUẬT KIẾN TRÚC CÔ LẬP & ĐẶT TÊN TỰ NHIÊN (FEATURE ISOLATION & CONTEXT-NEUTRAL NAMING)

### 2.1. Cô lập tính năng tuyệt đối (Vertical Slice / Feature Isolation)
- Mọi tính năng phải được đóng gói trong thư mục cô lập riêng biệt: `src/features/<ten-tinh-nang>/` (hoặc `features/<ten-tinh-nang>/`).
- Cấu trúc chuẩn bên trong mỗi thư mục tính năng:
  ```text
  src/features/<ten-tinh-nang>/
  ├── ui/             # Giao diện, màn hình, component riêng của tính năng
  ├── model/          # State, hooks, business logic nội bộ
  ├── api/            # Tương tác dữ liệu, network, storage của tính năng
  └── index.ts        # PUBLIC CONTRACT: Điểm xuất (export) duy nhất ra bên ngoài
  ```
- **Cấm xâm phạm biên giới (No Cross-Feature Deep Imports)**:
  - Tính năng A **tuyệt đối không được** import trực tiếp các file bên trong `ui/`, `model/`, `api/` của Tính năng B.
  - Mọi giao tiếp chỉ được đi qua `index` (Public Contract) hoặc hạ tầng dùng chung `src/shared/` (`components`, `utils`, `types`).
  - Tầng `src/app/` (Routing/Shell) chỉ làm nhiệm vụ lắp ghép các `features` lại với nhau, không chứa logic nghiệp vụ.

### 2.2. Đặt tên thư mục tự nhiên phục vụ Kiểm thử Ẩn danh (Blind Context-Neutral Naming)
- Đặt tên thư mục, file, hàm và test suite theo **ngôn ngữ miền nghiệp vụ tự nhiên** (ví dụ: `billing`, `workspace-canvas`, `user-session`, `document-export`).
- **NGHIÊM CẤM** đặt tên mang tính chất chắp vá, lộ lịch sử sửa lỗi hoặc lộ ngữ cảnh prompt cho AI ở các vòng sau:
  - Cấm các từ khóa trong tên file/thư mục: `temp`, `tmp`, `hack`, `fix`, `bugfix`, `patch`, `v2`, `v3`, `new`, `old`, `backup`, `copy`, `ai`, `vibe`, `dummy`, `mock_test`.
- Mục đích: Giấu toàn bộ bối cảnh lịch sử để khi chạy **Kiểm thử Ẩn danh (Blind Testing)**, bộ chấm điểm đánh giá thuần túy trên chất lượng thực tế mà không bị thiên kiến.

---

## 3. LUẬT CẤM COMMENT TUYỆT ĐỐI (ZERO-COMMENT POLICY)

> **CẤM TUYỆT ĐỐI AI viết bất kỳ ghi chú (comment) nào vào trong mã nguồn.**

- **Không dùng**: `// ...`, `/* ... */`, `/** ... */`, `# ...` (trong Python/YAML/Shell trừ dòng shebang `#!/...` đầu file), `<!-- ... -->` (trong HTML/JSX/Vue/Markdown code).
- **Không để lại**: `TODO`, `FIXME`, `NOTE`, `HACK`, code cũ bị comment-out, hoặc lời giải thích kiểu `// Hàm này dùng để...`, `// Sửa lỗi...`.
- **Giải pháp thay thế bắt buộc**:
  - Viết **Self-Documenting Code**: Tên biến, tên hàm, tên hằng số và kiểu dữ liệu (Type/Interface) phải tự nói lên ý nghĩa của chúng.
  - Nếu một đoạn code phức tạp đến mức bạn muốn viết comment giải thích, hãy **tách nó thành một hàm con có tên rõ nghĩa**.
  - Mọi tài liệu kiến trúc hoặc ánh xạ màn hình phải nằm ở `FEATURE_MAP.md` hoặc `PROJECT.md`, tuyệt đối không nằm trong file code.

---

## 4. BẢN ĐỒ TÍNH NĂNG (FEATURE MAP)

Mọi dự án phải duy trì cặp file Bản đồ Tính năng tại gốc dự án (`FEATURE_MAP.md` và `feature-map.json`). Trước khi sửa hoặc thêm tính năng, AI phải đọc bản đồ này; sau khi làm xong, AI bắt buộc cập nhật bản đồ khớp 100% với code.

Mỗi tính năng/màn hình trong Bản đồ Tính năng bắt buộc định nghĩa đủ 4 trụ cột:
1. **Định danh & Đường dẫn màn hình (`id`, `screenName`, `route`)**: Màn hình tên là gì, truy cập ở URL/View nào.
2. **Vị trí trong Code (`featureDir`, `entryFile`)**: Nằm ở thư mục cô lập nào, file khởi đầu là gì.
3. **Phím tắt (`shortcuts`)**: Tổ hợp phím tắt (`Ctrl+K`, `Escape`, `Alt+S`...) và hành động kích hoạt tương ứng.
4. **Hợp đồng Thẻ DOM (`domContract`)**:
   - `rootSelector`: Thẻ DOM bao ngoài của màn hình (ví dụ: `[data-testid="screen-workspace"]`).
   - `elements`: Danh sách các thẻ DOM tương tác cốt lõi (`button`, `input`, `dialog`...) kèm `data-testid` hoặc selector cố định để hệ thống Tự kiểm chứng (Verification Skill) truy vấn chính xác.

---

## 5. KỸ NĂNG TỰ KIỂM CHỨNG & VÒNG LẶP ẨN DANH 10/10 (VERIFICATION & 10/10 LOOP)

AI **không bao giờ được phép báo cáo "Đã xong"** chỉ dựa vào việc sửa code trên mặt chữ. Trước khi kết thúc nhiệm vụ, bắt buộc thực thi quy trình **Verification & Blind Loop 10/10** (chi tiết trong skill `vibe-verification-loop`):

### 5.1. Tự kiểm chứng thực tế (Real Environment Verification)
- Mở ứng dụng thật qua **Chrome DevTools Protocol (MCP `chrome-devtools`)** hoặc bộ mô phỏng (Simulator/Playwright).
- Đối chiếu trực tiếp với `feature-map.json`:
  - Truy cập đúng `route`.
  - Kiểm tra sự tồn tại và hiển thị của mọi thẻ DOM trong `domContract`.
  - Kích hoạt thử các phím tắt trong `shortcuts` (`press_key`) và các nút bấm (`click`), xác nhận trạng thái DOM thay đổi đúng thiết kế.
  - Kiểm tra Console (`list_console_messages`) và Network (`list_network_requests`): Đảm bảo **0 Console Error, 0 Uncaught Exception, 0 Network Failure**.

### 5.2. Kiểm thử Ẩn danh & Vòng lặp Ép đạt 10/10 (Autonomous 10/10 Loop)
Đánh giá kết quả theo **Thang điểm 10 (5 hạng mục × 2 điểm)**:
1. **Rào chắn cứng & Zero-Comment (2.0đ)**: Chạy `node scripts/vibe-guard.mjs` đạt 0 vi phạm (0 comment, 0 vi phạm cô lập thư mục, 0 vi phạm Quy tắc vàng).
2. **Đồng bộ Feature Map (2.0đ)**: Mọi màn hình, file code, phím tắt và thẻ DOM đều khớp tuyệt đối với `feature-map.json`.
3. **Runtime Sạch trên Trình duyệt/Mô phỏng (2.0đ)**: Xác thực qua CDP/Simulator không có lỗi Console, không lỗi Network, không tràn/vỡ giao diện.
4. **Tương tác & Phím tắt (2.0đ)**: Toàn bộ luồng thao tác chính và phím tắt hoạt động mượt mà từ đầu đến cuối.
5. **Kiểm thử Ẩn danh (Blind Audit) (2.0đ)**: Cấu trúc thư mục đặt tên tự nhiên, giấu bối cảnh, vượt qua bài kiểm tra độc lập không cần mớm dữ liệu giả.

> **LỆNH LOOP BẮT BUỘC**:
> Nếu tổng điểm **< 10/10**, AI **BỊ CẤM DỪNG LẠI**. AI phải tự động:
> `Phân tích điểm trừ` $\rightarrow$ `Sửa code / Cập nhật Feature Map` $\rightarrow$ `Chạy lại Rào chắn cứng` $\rightarrow$ `Kiểm chứng lại trên trình duyệt` $\rightarrow$ `Chấm điểm lại`
> Lặp lại liên tục cho đến khi đạt tuyệt đối **10/10** mới được phép bàn giao cho người dùng.
