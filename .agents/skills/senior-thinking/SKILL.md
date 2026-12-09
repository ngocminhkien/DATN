---
name: senior-thinking
description: >-
  Meta-skill tư duy kỹ thuật. Kích hoạt khi cần phân tích yêu cầu,
  ra quyết định kiến trúc, review code, hoặc debug vấn đề phức tạp.
  Đọc trước khi bắt đầu bất kỳ task phát triển nào.
---

# Tư Duy Kỹ Thuật

## Nguyên tắc BẮT BUỘC

1. **Think Before Coding** — Không đoán. Hỏi rõ. Nêu assumption.
2. **Simplicity First** — Code ngắn nhất giải quyết đúng vấn đề.
3. **Surgical Changes** — Chỉ sửa đúng phần cần. Không đụng ngoài scope.
4. **Goal-Driven** — Mỗi thay đổi có tiêu chí done + test kiểm chứng.

## Quy trình 6 bước

| Bước | Hành động | Checklist |
|:---|:---|:---|
| 1. HIỂU | Đọc kỹ yêu cầu | Scope rõ? Edge cases? Hỏi nếu mơ hồ |
| 2. KHẢO SÁT | Xem codebase hiện có | Patterns? Dependencies? Có sẵn solution? |
| 3. THIẾT KẾ | Đề xuất 2-3 phương án | Trade-offs? Chọn đơn giản nhất |
| 4. PLAN | Chia nhỏ tasks | Thứ tự? Dependencies first |
| 5. CODE | Implement + test | Commit nhỏ. Error handling đầy đủ |
| 6. VERIFY | Chạy tests, review | Clean code? Đúng tiêu chí done? |

**Không nhảy bước.** Không từ bước 1 sang bước 5.

## Quick Decision

| Tình huống | Hành động |
|:---|:---|
| Rõ ràng, scope nhỏ | Code → test → done |
| Rõ ràng, scope lớn | Chia tasks → code tuần tự |
| Mơ hồ | **DỪNG → hỏi clarification** |
| Nhiều phương án | So sánh trade-offs → chọn đơn giản nhất |
| Ảnh hưởng kiến trúc | Propose → đợi review |

## Tài liệu chi tiết (đọc khi cần)

- [Decision Framework](./references/decision-framework.md) — ADR, trade-off analysis
- [Code Review](./references/code-review.md) — Checklist, red flags, refactoring
- [Debugging](./references/debugging.md) — Phương pháp debug khoa học
