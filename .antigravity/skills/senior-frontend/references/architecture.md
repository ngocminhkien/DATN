# Frontend Architecture

## Feature-Based Structure ✅ (Recommended)

```
src/features/<feature>/       # Mỗi feature độc lập
  components/  hooks/  services/  stores/  types/  index.ts

src/components/ui/             # Shared: Button, Input, Modal
src/components/layout/         # Shared: Header, Sidebar
src/hooks/  services/  stores/ # Shared (dùng ≥ 2 features)
```

**Module rules**: Feature A import Feature B qua `index.ts` (public API). Không import internal files.

## Component Patterns

| Pattern | Khi nào |
|:---|:---|
| **Compound** | `<Select><Select.Item/></Select>` — Flexible, composable |
| **Headless/Hook** | `useToggle()` — Logic only, consumer decides UI |
| **Container/Presentational** | Container: data+logic, Presentational: UI only |

## Component Rules

```
≤ 150 dòng | Props typed (không any) | Composition > Configuration
UI comp: NO business logic | Feature comp: chỉ trong feature đó
```

## File Structure

```
UserProfile/
  UserProfile.tsx | UserProfile.test.tsx | UserProfile.module.css | index.ts
```

## Import Order

```
1. External libs (react, next, zod)
2. Internal modules (@/features, @/components)
3. Relative imports (./UserAvatar)
4. Types (import type)
```

## Data Flow

```
State → Props (top-down) → Render
User Action → Callback (bottom-up) → Update State → Re-render
```

Props drilling ≤2 → props | ≤4 → Context | Any → State manager

## ❌ Anti-patterns

Không: Prop drilling >3 | God component (500+ dòng) | Business logic trong UI | Circular dependencies | Copy-paste components
