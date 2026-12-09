# 01 — Khởi Tạo & Kiến Trúc

> Chi tiết: `.agents/skills/senior-backend/references/architecture.md`

## Chọn Architecture

| Bối cảnh | Pattern |
|:---|:---|
| Default / Team nhỏ | **Modular Monolith** ✅ |
| CRUD đơn giản / MVP | Layered |
| Domain phức tạp | Clean Architecture |
| Team >20, scale riêng | Microservices |

## Chọn Database

| Bối cảnh | Database |
|:---|:---|
| Default / Có relationships | **PostgreSQL** ✅ |
| Schema linh hoạt | MongoDB |
| Cache / Key-value | Redis |
| Full-text search | Elasticsearch |

## Checklist khởi tạo

```
□ Architecture pattern    □ Error handling
□ Project structure       □ Logging (structured)
□ Env vars + validation   □ Linting + formatting
□ Database + ORM          □ Testing framework
□ Docker + compose        □ README
```