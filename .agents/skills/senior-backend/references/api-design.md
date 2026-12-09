# API Design

## REST Rules

```
Resources:  /api/v1/users (plural, kebab-case)
Actions:    POST /api/v1/orders/123/cancel
Versioning: URL path (/api/v1/) ✅
```

## HTTP Methods & Status Codes

| Method | Success | Khi nào |
|:---|:---|:---|
| GET | 200 | Lấy data |
| POST | 201 | Tạo mới |
| PUT/PATCH | 200 | Cập nhật |
| DELETE | 204 | Xóa |

| Error Code | Ý nghĩa |
|:---|:---|
| 400 | Validation error |
| 401 | Chưa auth |
| 403 | Không đủ quyền |
| 404 | Không tìm thấy |
| 409 | Conflict (duplicate) |
| 422 | Business rule violation |
| 429 | Rate limited |

## Response Format

```json
{"success":true,"data":{...},"pagination":{"page":1,"limit":20,"total":150,"totalPages":8}}
{"success":false,"error":{"code":"VALIDATION_ERROR","message":"...","details":[{"field":"email","message":"Invalid"}],"traceId":"abc-123"}}
```

## Pagination

| Kiểu | Khi nào | URL |
|:---|:---|:---|
| **Offset** (default) | Admin, jump to page | `?page=2&limit=20` |
| **Cursor** | Feeds, infinite scroll | `?cursor=xxx&limit=20` |

## Filtering, Sorting

```
Filter: ?category=electronics&minPrice=100
Sort:   ?sort=-createdAt (prefix - = DESC)
Search: ?search=laptop
Fields: ?fields=id,name,email
```

## REST vs GraphQL vs gRPC

| | REST | GraphQL | gRPC |
|:---|:---|:---|:---|
| **Use** | CRUD, public API | Complex data, mobile | Internal services |
| **Caching** | HTTP cache ✅ | Custom | Không |

## Rate Limiting

```
Headers: X-RateLimit-Limit: 100 | X-RateLimit-Remaining: 95 | X-RateLimit-Reset: timestamp
Tiers:   Anonymous 30/min | Auth 100/min | Premium 1000/min
```

## ❌ Anti-patterns

Không: Chatty API (10 requests/page) | Expose DB schema | No pagination | 200 OK + error body | Breaking without version
