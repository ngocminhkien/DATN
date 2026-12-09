# Backend Security

## Authentication

**JWT Flow**: Access token (15-30min, memory) + Refresh token (7-30d, httpOnly cookie, rotate after use)

```
Login → issue tokens → API calls with Bearer token → Token expired → Refresh → New pair
Reused old refresh? → Revoke ALL tokens (compromise detected)
```

**SPA**: OAuth2 + PKCE (KHÔNG Implicit Flow)
**Web truyền thống**: Session (Redis, httpOnly + secure + sameSite=strict)

## Authorization

```
RBAC: User → Roles → Permissions (Admin:[read,write,delete], Viewer:[read])
ABAC: Policy rules (user can edit IF order.userId === user.id)
Luôn check ở SERVER. Client-side check chỉ là UX.
```

## Input Validation

```
Validate ở: Client (UX only) → API Gateway → Service → Database
Server validation BẮT BUỘC, ngay cả khi client đã validate.
```

## OWASP Top 10 — Quick Checklist

| Threat | Prevention |
|:---|:---|
| SQL Injection | Parameterized queries. KHÔNG string concat |
| Broken Auth | Bcrypt (≥12 rounds). Lockout 5 fails. "Invalid credentials" (không leak user exists) |
| Sensitive Data | HTTPS + HSTS. Encrypt at rest. Không log PII |
| XSS | Escape output. CSP header. httpOnly cookies. Không dangerouslySetInnerHTML |
| CSRF | CSRF token + SameSite cookie |
| CORS | Whitelist origins. KHÔNG `origin: '*'` prod |

## Secrets

```
❌ Hardcode secrets | ❌ Commit .env
✅ Secrets manager (Vault/Doppler) | ✅ Rotate định kỳ | ✅ Different per environment
```

## Security Checklist

```
□ Bcrypt password (≥12)     □ HTTPS + HSTS
□ JWT rotation              □ CSP header
□ Auth check mọi endpoint   □ CORS whitelist
□ Parameterized queries     □ No secrets in code
□ Input validation server   □ Rate limiting
□ File upload validation    □ Remove Server header
```
