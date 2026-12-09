# Debugging Methodology

## 5 Bước Debug Khoa Học

| Bước | Hành động |
|:---|:---|
| 1. REPRODUCE | Tìm minimal steps tái hiện. **Không sửa khi chưa reproduce.** |
| 2. ISOLATE | Layer nào? Binary search: comment nửa code → bug còn? `git bisect` |
| 3. HYPOTHESIZE | Liệt kê nguyên nhân có thể → xếp theo xác suất |
| 4. TEST | Thay đổi MỘT biến mỗi lần. Ghi kết quả. |
| 5. FIX + PREVENT | Sửa root cause (không symptom). Viết regression test. |

## Common Bug Patterns

| Bug | Triệu chứng | Fix |
|:---|:---|:---|
| **Race Condition** | Chỉ xảy ra đôi khi | Mutex, transactions, idempotency |
| **Memory Leak** | App chậm dần, OOM | Cleanup effects, WeakRef, bounded cache |
| **N+1 Query** | Load chậm khi data nhiều | Eager loading, DataLoader, batch |
| **Stale Closure** | State cũ trong callback | useRef, functional update |
| **CORS Error** | Request blocked | Configure CORS middleware (KHÔNG `*` prod) |
| **Timezone** | Thời gian sai | Store UTC, convert khi hiển thị |

## Tools

```
Backend:  Debugger (VS Code) | Structured logging | EXPLAIN ANALYZE | Profiler
Frontend: DevTools | React/Vue DevTools | Performance tab | Lighthouse
Database: EXPLAIN ANALYZE | \di (indexes) | pg_locks | Slow query log
```

## git bisect

```bash
git bisect start → git bisect bad → git bisect good <hash> → test → good/bad → repeat → reset
Tự động: git bisect run npm test
```

## ❌ Anti-patterns

Không: printf-only debug | Fix symptom | Đổi nhiều thứ cùng lúc | Skip reproduction | Không viết test sau fix
