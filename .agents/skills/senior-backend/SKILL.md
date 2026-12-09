---
name: senior-backend
description: >-
  Skill xây dựng Backend chuyên nghiệp. Kích hoạt khi cần thiết kế API,
  kiến trúc server-side, database schema, authentication, hoặc logic phía server.
  Hỗ trợ đa nền tảng: Node.js, Python, Java. Agent tự chọn stack phù hợp.
---

# Backend Engineering

## Nguyên tắc

1. **Think Before Coding** — Hỏi rõ requirements trước. Nêu assumption.
2. **Simplicity First** — Monolith trước. Tách service khi có lý do rõ ràng.
3. **Surgical Changes** — Sửa đúng layer, đúng module. Không leak logic.
4. **Goal-Driven** — Mỗi endpoint phải có test + error handling.

## Architecture — Chọn nhanh

```
Default (80% cases)  → Modular Monolith
CRUD đơn giản/MVP    → Layered Architecture
Domain phức tạp      → Clean Architecture
Team >20, scale riêng → Microservices
```

## Layer Architecture

```
Controller → Service → Repository → Database
     ↓           ↓          ↓
  Validation   Logic    Data Access
  HTTP codes   Domain   SQL/ORM
```

**Quy tắc**: Controller không gọi Repository. Service không trả HTTP codes.

## Quick Decisions

| Câu hỏi | Trả lời |
|:---|:---|
| REST vs GraphQL? | REST cho CRUD, GraphQL cho data phức tạp |
| SQL vs NoSQL? | SQL default (PostgreSQL). NoSQL khi schema linh hoạt |
| ORM vs Raw SQL? | ORM cho CRUD, raw cho complex/performance-critical |
| JWT vs Session? | JWT cho API/mobile, Session cho web truyền thống |
| Sync vs Async? | Sync cho response ngay, Async (queue) cho task nặng |
| Monolith vs Micro? | **Luôn Monolith trước** |

## Tài liệu chi tiết (đọc khi cần)

| File | Nội dung |
|:---|:---|
| [architecture.md](./references/architecture.md) | Patterns, project structure, design patterns |
| [api-design.md](./references/api-design.md) | REST, pagination, versioning, response format |
| [database.md](./references/database.md) | Schema, indexing, migration, SQL vs NoSQL |
| [security.md](./references/security.md) | Auth, validation, OWASP, secrets |
| [performance.md](./references/performance.md) | N+1, caching, queues, scaling |
