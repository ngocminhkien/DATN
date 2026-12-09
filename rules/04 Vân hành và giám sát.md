# 04 — Vận Hành & Giám Sát

> Chi tiết: `.agents/skills/senior-fullstack/references/devops.md`
> Chi tiết: `.agents/skills/senior-fullstack/references/monitoring.md`

## Docker

```
Multi-stage build | Non-root user | Health checks | Pin versions | docker-compose cho dev
```

## CI/CD

```
Lint → Unit Test → Integration Test → Build → Deploy
~2min    ~5min        ~5min           ~3min    ~5min
```

## Deploy

```
Blue-Green: Zero downtime, instant rollback
Canary:     5%→25%→50%→100%, risk thấp
Rolling:    Kubernetes default
```

## Monitoring

```
LOGS → What happened? (Pino → ELK)
METRICS → How fast? (Prometheus → Grafana)
TRACES → Where? (OpenTelemetry → Jaeger)
```

## Alerting

```
P1 CRITICAL: Service down       → Ngay lập tức
P2 HIGH:     Feature broken      → <30 phút
P3 MEDIUM:   Performance giảm   → <4 giờ
P4 LOW:      Informational      → Ngày kế tiếp
```