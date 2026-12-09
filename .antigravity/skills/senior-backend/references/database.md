# Database Design

## Schema Conventions

```sql
-- Tables: snake_case plural | Columns: snake_case | PK: id | FK: <table_singular>_id
-- Indexes: idx_<table>_<cols> | Constraints: chk_/uq_<table>_<col>

CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- ... columns ...
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  deleted_at  TIMESTAMPTZ NULL  -- Soft delete (chỉ khi cần audit)
);
```

## ID Strategy

| | Auto-increment | UUID v7/ULID ✅ |
|:---|:---|:---|
| Public API? | ❌ Enumerable | ✅ Not guessable |
| Globally unique? | ❌ | ✅ |
| Sortable? | ✅ | ✅ |

## Indexing

```
✅ Index: WHERE columns, JOIN columns, ORDER BY, Foreign keys
❌ Skip:  Ít query, low cardinality (boolean), tables <1000 rows

CREATE INDEX idx_orders_status_created ON orders(status, created_at);  -- Composite
CREATE INDEX idx_orders_pending ON orders(created_at) WHERE status='PENDING';  -- Partial
```

Check: `EXPLAIN ANALYZE SELECT ...` → Seq Scan ❌ (cần index) | Index Scan ✅

## SQL vs NoSQL

```
Có relationships → PostgreSQL ✅ | Flexible schema → MongoDB | Key-value → Redis
Full-text search → Elasticsearch | Time-series → TimescaleDB | Graph → Neo4j
Không chắc → PostgreSQL (hỗ trợ JSON, full-text, time-series)
```

## Migration Rules

```
1. Reversible (up + down)
2. Không sửa migration đã chạy staging/prod
3. Tách data migration khỏi schema migration
4. Backup TRƯỚC khi chạy prod

Safe:  ADD COLUMN nullable | ADD COLUMN with default
Danger: ADD COLUMN NOT NULL → thêm nullable → backfill → set NOT NULL
Never: DROP COLUMN prod mà chưa deploy code bỏ dùng column
```

## Query Optimization

```
□ SELECT specific columns (không *)
□ Index cho WHERE/JOIN/ORDER BY
□ LIMIT cho pagination
□ Batch INSERT/UPDATE thay vì loop
□ Connection pooling
□ Prepared statements
```
