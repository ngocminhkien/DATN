# UI/UX Engineering

## Design Tokens

```css
:root {
  /* Colors (HSL) */
  --color-primary-500: hsl(220, 80%, 50%);
  --color-neutral-900: hsl(220, 15%, 10%);
  --color-success: hsl(145, 65%, 42%);
  --color-error: hsl(0, 75%, 55%);

  /* Spacing (4px base) */
  --space-1: 0.25rem; --space-2: 0.5rem; --space-4: 1rem; --space-8: 2rem;

  /* Typography */
  --font-sans: 'Inter', system-ui, sans-serif;
  --text-sm: 0.875rem; --text-base: 1rem; --text-xl: 1.25rem; --text-3xl: 1.875rem;

  /* Shadows, Radius, Transitions */
  --shadow-md: 0 4px 6px rgba(0,0,0,0.07);
  --radius-md: 0.375rem; --radius-lg: 0.5rem;
  --transition-fast: 150ms ease; --transition-normal: 250ms ease;

  /* Z-index scale */
  --z-dropdown: 100; --z-modal: 400; --z-toast: 500;
}
```

Dark mode: Invert neutral scale. `[data-theme="dark"]`.

## Responsive

```
Mobile-first. Breakpoints: sm 640px | md 768px | lg 1024px | xl 1280px
Mobile: Stack column | Tablet: 2 columns | Desktop: Full layout
Nav: Bottom tabs (mobile) → Sidebar (desktop)
```

## Animation

```
✅ Animate: Feedback (click), transitions (modal), attention (notification)
❌ Don't: Decorative-only, >500ms micro-interactions, blocking user action

Timing: Micro 150ms | Enter 250ms | Exit 150ms (shorter) | Complex 400ms
Respect: @media (prefers-reduced-motion: reduce) { animation-duration: 0.01ms !important; }
```

## Typography

```
h1: 1 per page | Line length: 45-75 chars | Body line-height: 1.5
```

## ❌ Anti-patterns

Không: Magic numbers CSS | No loading/error/empty states | Fixed px fonts (dùng rem) | z-index: 99999 | !important abuse
