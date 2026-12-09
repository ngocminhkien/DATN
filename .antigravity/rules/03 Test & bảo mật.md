# 03 — Test & Bảo Mật

> Chi tiết: `.agents/skills/senior-fullstack/references/testing-strategy.md`
> Chi tiết: `.agents/skills/senior-backend/references/security.md`

## Testing Pyramid

```
E2E   (~10%) — Critical user flows (login, checkout)
Integ (~20%) — API + Components + DB
Unit  (~70%) — Business logic, pure functions
```

## Security Checklist

```
Auth:   Bcrypt hash | JWT 15-30min + Refresh rotation | httpOnly cookie
Authz:  Check MỌI endpoint | RBAC | No IDOR
Input:  Server-side validation LUÔN | Parameterized queries | Sanitize HTML
Headers: HTTPS + HSTS | CSP | CORS whitelist (KHÔNG origin:*)
Data:   Encrypt at rest | Không log PII/tokens | Secrets trong env/vault
```
