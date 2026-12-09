# Monitoring & Observability

## 3 Trụ Cột

```
LOGS    → What happened?    (Pino/Winston → ELK)
METRICS → How much/fast?    (Prometheus → Grafana)
TRACES  → Where (flow)?     (OpenTelemetry → Jaeger)
```

## Structured Logging

```json
{"level":"INFO","timestamp":"...","service":"order-svc","traceId":"abc","message":"Order placed","context":{"userId":"123","amount":99.99},"duration":245}
```

```
FATAL: App unusable | ERROR: Cần investigate | WARN: Bất thường | INFO: Business event | DEBUG: Dev only
Redact: password, token, creditCard, PII → [REDACTED]
```

## Metrics — RED Method

| Metric | Alert |
|:---|:---|
| **R**ate (req/s) | Spike >2x normal |
| **E**rrors (%) | >1% total |
| **D**uration (latency) | p99 >2s |

## Alerting

| Severity | Response | Example |
|:---|:---|:---|
| P1 CRITICAL | Ngay lập tức | Service down, 100% errors |
| P2 HIGH | <30 phút | Payment fails >5% |
| P3 MEDIUM | <4 giờ | Error rate >1% |
| P4 LOW | Ngày kế | Disk >70% |

Mỗi alert kèm runbook. Không alert nếu không cần action.

## Health Checks

```
GET /health       → 200 {"status":"ok"}                          # Liveness
GET /health/ready → 200 {"status":"ready","checks":{db,redis}}   # Readiness
```

Live fail → restart. Ready fail → remove from LB.

## Checklist

```
□ Structured JSON logging    □ RED metrics dashboard
□ TraceId propagation        □ Alerting rules + runbooks
□ Sensitive data redaction   □ Health endpoints
□ Log rotation               □ Uptime monitoring
```
