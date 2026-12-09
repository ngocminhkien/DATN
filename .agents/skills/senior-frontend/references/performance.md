# Frontend Performance

## Core Web Vitals

| Metric | Good | What |
|:---|:---|:---|
| LCP | ≤ 2.5s | Thời gian render phần tử lớn nhất |
| INP | ≤ 200ms | Responsiveness khi interact |
| CLS | ≤ 0.1 | Layout shift |

## Bundle

```
Code splitting: Route-based (auto Next.js) + lazy() cho heavy components
Tree shaking: import { debounce } from 'lodash-es' ✅ | import _ from 'lodash' ❌
Target: Initial JS <200KB gzip | Per-route <50KB | Total page <500KB
```

## Images

```
Format: WebP (photos) | SVG (icons) | AVIF (best compression)
Lazy: loading="lazy" below fold | priority above fold
Responsive: srcset + sizes | Next.js <Image> auto-optimize
Always: width + height attributes (prevent CLS)
```

## Rendering

```
useMemo: Expensive calculations | useCallback: Stable function refs
React.memo: Pure components (measured need) | Virtual scrolling: Lists >100 items
Debounce: Search input 300ms | Throttle: Scroll handler 100ms
State colocation: Đặt state gần component dùng nó (tránh parent re-render thừa)
```

## Network

```
Parallel: Promise.all([fetchA(), fetchB()])
Prefetch: queryClient.prefetchQuery on hover
Dedup: React Query auto (same queryKey → 1 request)
Preconnect: <link rel="preconnect" href="https://api.myapp.com" />
```

## Checklist

```
□ Code splitting        □ WebP images + lazy load
□ Tree shaking          □ width/height on images
□ Bundle < 200KB gzip   □ Virtual scroll long lists
□ Debounce inputs       □ Preconnect API/CDN
```
