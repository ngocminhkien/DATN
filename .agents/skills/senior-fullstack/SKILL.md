---
name: senior-fullstack
description: >-
  Skill xây dựng Fullstack chuyên nghiệp. Kích hoạt khi cần thiết kế hệ thống
  end-to-end, tích hợp frontend-backend, CI/CD, deployment, monitoring, hoặc
  testing strategy. Orchestrate giữa backend và frontend skills.
---

# Fullstack Engineering

## Nguyên tắc

1. **Think Before Coding** — Hỏi rõ scope end-to-end. Nêu assumption về data flow.
2. **Simplicity First** — Monorepo khi team nhỏ. Đừng microservices khi chưa cần.
3. **Surgical Changes** — Sửa FE không đụng BE nếu API contract không đổi.
4. **Goal-Driven** — Mỗi feature phải có E2E test cho critical path.

## Nguyên tắc vàng: API Contract First

```
1. Define API contract (OpenAPI/GraphQL schema) TRƯỚC khi code
2. FE mock API từ contract → build UI song song
3. BE implement theo contract
4. Tích hợp + contract testing
```

## System Architecture

```
Client → CDN/LB → Web Server → Backend API → Database
                                    ↓
                              Cache (Redis) + Queue (Bull) + Storage (S3)
```

## Quick Decisions

| Câu hỏi | Trả lời |
|:---|:---|
| Monorepo vs Multi-repo? | Monorepo cho team nhỏ, Multi cho deploy độc lập |
| BFF Pattern? | Khi FE cần aggregate từ nhiều services |
| WebSocket vs SSE? | WS bidirectional (chat), SSE server-push (notify) |
| Docker vs Serverless? | Docker cho control, Serverless cho burst |
| Auth flow SPA? | OAuth2 + PKCE, access token memory, refresh httpOnly |

## Shared Types (FE ↔ BE)

```typescript
// packages/shared-types/src/user.ts — cả FE và BE import từ đây
export interface User { id: string; email: string; name: string; role: UserRole; }
export enum UserRole { ADMIN = 'ADMIN', USER = 'USER' }
export interface CreateUserDTO { email: string; name: string; password: string; }
```

## Tài liệu chi tiết (đọc khi cần)

| File | Nội dung |
|:---|:---|
| [system-design.md](./references/system-design.md) | Integration, BFF, real-time, monorepo |
| [devops.md](./references/devops.md) | Docker, CI/CD, deployment strategies |
| [monitoring.md](./references/monitoring.md) | Logging, metrics, tracing, alerting |
| [testing-strategy.md](./references/testing-strategy.md) | Testing pyramid, E2E, load testing |
