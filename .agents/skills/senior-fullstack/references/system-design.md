# System Design

## Framework: RESHADED

```
Requirements → Estimation → Storage schema → High-level design → API design → Detailed design → Evaluation → Distinctive features
```

## API Contract First

```
1. Define contract (OpenAPI/GraphQL) TRƯỚC khi code
2. FE mock → build UI | BE implement → match spec
3. Tích hợp + contract testing
```

## Integration Patterns

**BFF**: Khi mobile cần data khác web, hoặc aggregate nhiều services
**Real-time**: WebSocket (bidirectional: chat) | SSE (server-push: notifications) ✅ simpler | Long Polling (fallback)

## Auth Flow (SPA)

```
Register → Verify email → Login → Access+Refresh tokens → API calls
401 → Auto refresh → New tokens → Retry → Nếu refresh reused → Revoke all
```

## FE-BE Integration Checklist

```
□ Centralized API client + auth interceptor
□ Loading + Error + Empty states mọi async op
□ Shared types package (FE + BE)
□ Optimistic updates where appropriate
□ Debounced search/filter
```

## Monorepo (Turborepo/Nx)

```
apps/web/  apps/api/  apps/admin/
packages/shared-types/  packages/ui/  packages/config-*/
```

Shared types: cả FE và BE import `@monorepo/shared-types`

## ❌ Anti-patterns

Không: FE+BE develop riêng rẽ (dùng Contract First) | No shared types | Different error formats | Tight coupling FE↔BE internals
