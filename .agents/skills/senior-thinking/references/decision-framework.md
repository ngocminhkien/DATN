# Decision Framework

## ADR Template (Architecture Decision Record)

```markdown
# ADR-{N}: {Title}
Status: Proposed | Accepted | Deprecated
Context: Vấn đề cần giải quyết
Decision: Quyết định + lý do
Alternatives: | Option | Pros | Cons | Why not |
Consequences: Positive / Negative / Risks
```

Viết ADR khi: chọn tech stack, đổi architecture, build vs buy, breaking changes.

## Trade-off Analysis — SACRED

| Tiêu chí | Câu hỏi |
|:---|:---|
| **S**calability | Scale đến bao nhiêu? |
| **A**vailability | Uptime cần bao nhiêu? |
| **C**onsistency | Data consistency level? |
| **R**esiliency | Phục hồi khi lỗi thế nào? |
| **E**fficiency | Cost/resource? |
| **D**ev Experience | Learning curve? Tooling? |

## Decision Trees

**Architecture**: Mới + team <5 → Modular Monolith ✅ | Team >20 + deploy riêng → Microservices
**Database**: Có relationships → PostgreSQL ✅ | Flexible schema → MongoDB | Key-value → Redis
**Caching**: Ít đổi → Cache-aside + TTL dài | Trung bình → Cache-aside + invalidation | Real-time → Pub/Sub

## Technical Debt

```
Track (backlog) → Assess (interest rate) → Prioritize (high interest first) → Budget (15-20%/sprint)
```

## ❌ Anti-patterns

| Sai | Đúng |
|:---|:---|
| Chọn tech vì "muốn học" | Chọn vì giải quyết vấn đề |
| Dùng 1 tool cho mọi thứ | Đánh giá từng vấn đề riêng |
| Phân tích quá lâu | Set deadline, "good enough" |
| "Company X dùng" | Context khác, problem khác |
