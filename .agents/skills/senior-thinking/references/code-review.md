# Code Review Checklist

## 7 Lớp Kiểm Tra

| Lớp | Kiểm tra |
|:---|:---|
| **Correctness** | Logic đúng? Edge cases? Null handling? Error handling? |
| **Design** | SRP? Coupling hợp lý? Interface rõ ràng? |
| **Readability** | Naming rõ? Functions <30 dòng? Không magic numbers? |
| **Performance** | N+1? Memory leaks? Unnecessary re-renders? |
| **Security** | Input validation? SQL injection? XSS? Auth checks? |
| **Testing** | Business logic tested? Edge cases? Không test implementation details? |
| **Documentation** | Public API có docs? Complex logic có comments (WHY)? |

## Red Flags

| Flag | Fix |
|:---|:---|
| God Class (>200 dòng) | Tách nhỏ |
| Deep nesting (>3 levels) | Early return |
| Long params (>4) | Object/DTO |
| Copy-paste code | Extract function |
| Dead code | Xóa — Git là backup |
| `doSomething(true, false, true)` | Named params / enum |

## Refactoring Patterns

**Extract Method**: Function dài → tách thành functions nhỏ có tên rõ nghĩa
**Guard Clauses**: Nested if → early return
**Strategy Pattern**: if/else chain → object map

## Review Communication

```
[Blocking]   — Phải sửa trước merge
[Nit]        — Nhỏ, sửa sau được
[Question]   — Cần giải thích
[Suggestion] — Optional improvement
```
