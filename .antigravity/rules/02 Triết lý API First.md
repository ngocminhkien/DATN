# 02 — API First

> Chi tiết: `.agents/skills/senior-backend/references/api-design.md`

## Nguyên tắc: Define API contract TRƯỚC khi code

```
Define contract → FE mock + BE implement song song → Tích hợp + test
```

## REST Quick Rules

```
GET /api/v1/users       → 200    POST /api/v1/users  → 201
PUT /api/v1/users/:id   → 200    DELETE              → 204
```

Pagination: `?page=1&limit=20` | Sort: `?sort=-createdAt` | Filter: `?status=active`

## Response Format

```json
{"success":true,"data":{...},"pagination":{"page":1,"limit":20,"total":150}}
{"success":false,"error":{"code":"NOT_FOUND","message":"...","traceId":"..."}}
```

## Khi nào dùng gì?

```
CRUD / Public API → REST    |    Data phức tạp / Mobile → GraphQL    |    Internal → gRPC
```