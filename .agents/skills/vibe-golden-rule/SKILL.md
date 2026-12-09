---
name: vibe-golden-rule
description: >-
  Thực thi Quy tắc Vàng (The Golden Rule): "Nhắc AI lần 1 có thể dùng Prompt, nhắc lần 2 bắt buộc biến thành Luật Chặn Tự Động của hệ thống". Kích hoạt ngay lập tức khi người dùng phàn nàn hoặc nhắc lại lần thứ 2 về một lỗi lặp lại, một vi phạm kiến trúc, hoặc một thói quen xấu của AI.
---

# Kỹ năng Quy Tắc Vàng (`vibe-golden-rule`)

> **"Nhắc lần 1 = Prompt & Rào chắn mềm (`AGENTS.md`). Nhắc lần 2 = Biến thành Rào chắn cứng tự động (`.agents/guardrails.json` / `scripts/vibe-guard.mjs`)."**

Khi người dùng phải nhắc đến lần thứ 2 về bất kỳ vấn đề nào (ví dụ: dùng sai thư viện, hardcode URL, quên `data-testid`, viết hàm quá dài, dùng `any` trong TypeScript...), việc xin lỗi bằng lời hay chỉ sửa mỗi chỗ vừa bị chỉ ra là **VI PHẠM NGHIÊM TRỌNG**.

---

## Quy trình Chuyển hóa Lời Nhắc Thành Luật Chặn Tự Động (4 Bước)

### Bước 1: Trích xuất Mẫu Vi Phạm (Extract Violation Pattern)
Phân tích lỗi mà người dùng vừa nhắc lần thứ 2 để chuyển thành điều kiện kiểm tra máy học / tĩnh:
- Lỗi đó xuất hiện ở loại file nào? (`fileExtensions`: `[".ts", ".tsx"]`)
- Biểu thức chính quy (`forbiddenPattern`) hoặc cấu trúc AST nào nhận diện được lỗi đó?
- Thông báo chặn (`errorMessage`) cần hiển thị ở cửa cuối là gì?

### Bước 2: Cấy Luật Vào Rào Chắn Cứng (`.agents/guardrails.json` hoặc `scripts/vibe-guard.mjs`)
Mở file `.agents/guardrails.json` và thêm một mục mới vào mảng `goldenRuleCustomChecks`:

```json
{
  "id": "no-explicit-any-type",
  "description": "Quy tắc vàng (Nhắc lần 2): Cấm sử dụng kiểu ': any' hoặc 'as any'",
  "fileExtensions": [".ts", ".tsx"],
  "forbiddenPattern": "(:\\s*any\\b|\\bas\\s+any\\b)",
  "errorMessage": "Vi phạm Quy tắc vàng: Cấm sử dụng kiểu 'any'. Hãy định nghĩa interface/type tường minh."
}
```
Nếu quy tắc phức tạp hơn một biểu thức Regex (ví dụ: giới hạn số dòng mỗi file < 250 dòng, hoặc bắt buộc cấu trúc thư mục), hãy viết trực tiếp một hàm kiểm tra vào `scripts/vibe-guard.mjs` và gọi hàm đó trong `runAllChecks()`.

### Bước 3: Kiểm Chứng Rào Chắn Cứng Đã Bắt Được Lỗi (Verify the Trap Works)
Trước khi sửa code ứng dụng, chạy:
```powershell
node scripts/vibe-guard.mjs
```
Xác nhận rằng `vibe-guard.mjs` **thực sự báo lỗi đỏ (Exit Code 1)** tại đúng vị trí vi phạm mà người dùng vừa nhắc.

### Bước 4: Sửa Code & Xác Nhận Vượt Qua Rào Chắn
1. Sửa toàn bộ các vị trí vi phạm trong codebase.
2. Chạy lại `node scripts/vibe-guard.mjs` cho đến khi đạt `PASS 100%` (Exit Code 0).
3. Cập nhật tóm tắt quy tắc vừa thêm vào `AGENTS.md` để cả Rào chắn mềm và Rào chắn cứng đều đồng bộ.
