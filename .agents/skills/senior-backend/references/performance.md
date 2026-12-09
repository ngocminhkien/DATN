# Backend Performance

## Mindset: Measure → Identify bottleneck → Optimize → Verify. Không optimize mọi thứ từ đầu.

## N+1 Query — Kẻ thù số 1

```
❌ Loop: users.forEach(u => findOrders(u.id))  → 101 queries cho 100 users
✅ Eager: User.findAll({ include: Order })       → 1-2 queries
✅ Batch: DataLoader / WHERE id IN (...)          → 1 query
```

## Caching

| Pattern | Khi nào |
|:---|:---|
| **Cache-aside** ✅ | Default. Check cache → miss → DB → store cache |
| Write-through | Cần cache always consistent |
| Write-behind | Write latency critical |

```
Cache keys: user:123:profile | users:list:page=1 | orders:stats
TTL: Static 24h | Profiles 15-60min | Search 5-15min | Real-time: KHÔNG cache
Invalidation: Event-driven khi data đổi. Không rely chỉ TTL.
```

## Query Optimization

| Slow Pattern | Fix |
|:---|:---|
| `SELECT *` | Select specific columns |
| `LIKE '%x%'` | Full-text search index |
| `ORDER BY` no index | Index on sort column |
| `OFFSET 10000` | Cursor-based pagination |
| Loop INSERT | Batch / bulkCreate |

## Queue — Khi nào dùng?

```
✅ Task > 1s (email, file processing) | Có thể retry (payment) | Không cần response ngay
❌ Cần real-time response | Simple CRUD

Rules: Idempotent | Small payload (chỉ ID) | Retry with backoff | Timeout | Monitor
```

## Scaling

```
Stateless app: Sessions → Redis | Files → S3 | Cache → Redis
Connection pooling: Pool size = (cores * 2) + spindles
Load balancing: Round Robin (stateless) | Least Connections (varied request time)
```

## Checklist

```
□ No N+1 queries          □ Connection pooling
□ Indexes cho hot queries  □ Batch operations
□ Application cache        □ Async heavy tasks (queue)
□ Pagination everywhere    □ Response time monitoring (p50/p95/p99)
```
