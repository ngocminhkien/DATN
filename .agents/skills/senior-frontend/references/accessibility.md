# Accessibility & i18n

## WCAG 2.1 AA — Minimum

| Principle | Checklist |
|:---|:---|
| **Perceivable** | Alt text mọi `<img>`. Contrast ≥4.5:1. Không chỉ dùng màu truyền thông tin |
| **Operable** | Keyboard access mọi chức năng. Focus visible. Click target ≥44px. Skip to main |
| **Understandable** | `<html lang="vi">`. Label rõ ràng. Error message cụ thể |
| **Robust** | Semantic HTML. ARIA đúng. Cross-browser |

## Semantic HTML (Dùng TRƯỚC khi nghĩ đến ARIA)

```html
<header> <nav> <main> <article> <section> <aside> <footer>
<button> (không <div onclick>) | <a href> (navigation) | <label for>
```

## ARIA Patterns

```html
<!-- Dialog -->
<dialog role="dialog" aria-modal="true" aria-labelledby="title">
  Focus trap + Return focus on close

<!-- Form -->
<input aria-describedby="help error" aria-invalid="true">
<p id="error" role="alert">Error message</p>
```

## i18n

```
Keys: "auth.login.title": "Đăng nhập" (namespace.section.key)
Params: "welcome": "Xin chào, {{name}}!" (KHÔNG concat)
Format: Intl.DateTimeFormat, Intl.NumberFormat
RTL: margin-inline-start thay vì margin-left
```

## ❌ Anti-patterns

Không: `<div onclick>` | Missing alt | Color-only indication | Placeholder as label | Small touch targets (<44px) | ARIA overuse (semantic HTML first)
