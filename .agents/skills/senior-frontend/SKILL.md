---
name: senior-frontend
description: >-
  Skill xây dựng Frontend chuyên nghiệp. Kích hoạt khi cần thiết kế UI/UX,
  component architecture, state management, hoặc tối ưu performance client.
  Hỗ trợ đa framework: React/Next.js, Vue/Nuxt, Angular, Svelte.
---

# Frontend Engineering

## Nguyên tắc

1. **Think Before Coding** — Hỏi rõ UX requirements. Nêu assumption về behavior.
2. **Simplicity First** — Component nhỏ, ít props. Không abstract quá sớm.
3. **Surgical Changes** — Sửa đúng component. Không refactor design system khi fix bug.
4. **Goal-Driven** — Mỗi component phải render đúng, handle error, responsive.

## Component Architecture

```
Pages/Routes    → URL routing, data fetching
Feature Comps   → Business logic, feature-specific
Layout Comps    → Header, Sidebar, Footer
UI Comps        → Button, Input, Modal (reusable, NO business logic)
Design Tokens   → Colors, spacing, typography
```

**Quy tắc**: Data flows top-down (props). Events flow bottom-up (callbacks).

## Component Rules

```
- Mỗi component ≤ 150 dòng → tách nếu dài hơn
- Props interface rõ ràng, typed → không any
- Composition > Configuration → <Card><CardHeader/></Card>
- UI component không chứa business logic
- Feature component chỉ dùng trong feature đó
```

## Quick Decisions

| Câu hỏi | Trả lời |
|:---|:---|
| CSR vs SSR vs SSG? | SSG static, SSR SEO+dynamic, CSR dashboard |
| State cho API data? | React Query / TanStack Query (KHÔNG Redux) |
| State cho UI? | useState (local), Zustand (shared), URL (filters) |
| CSS approach? | CSS Modules (isolation) hoặc Tailwind (rapid) |
| Form? | React Hook Form + Zod |
| Component lib? | Radix/shadcn (unstyled) > MUI (opinionated) |

## Tài liệu chi tiết (đọc khi cần)

| File | Nội dung |
|:---|:---|
| [architecture.md](./references/architecture.md) | Feature-based, Atomic, patterns |
| [state-management.md](./references/state-management.md) | Server vs client state, Zustand, React Query |
| [ui-ux.md](./references/ui-ux.md) | Design tokens, responsive, animation |
| [performance.md](./references/performance.md) | Core Web Vitals, bundle, images |
| [accessibility.md](./references/accessibility.md) | WCAG, ARIA, i18n |
