# DevOps & CI/CD

## Docker

```dockerfile
# Multi-stage: Build → Production
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
RUN adduser -S appuser
COPY --from=builder --chown=appuser /app/dist ./dist
COPY --from=builder --chown=appuser /app/node_modules ./node_modules
USER appuser
HEALTHCHECK CMD wget --spider http://localhost:3000/health || exit 1
CMD ["node", "dist/main.js"]
```

**Rules**: Non-root user | Pin versions | .dockerignore | COPY package* trước (cache) | npm ci

## Docker Compose (Dev)

```yaml
services:
  api:    build: ./apps/api    ports: ["3001:3001"]  depends_on: [db, redis]
  web:    build: ./apps/web    ports: ["3000:3000"]
  db:     image: postgres:16   healthcheck: pg_isready
  redis:  image: redis:7-alpine
```

## CI/CD Pipeline

```
Lint+TypeCheck → Unit Test → Integration Test → Build Docker → Deploy
     ~2min          ~5min         ~5min            ~3min        ~5min
```

Trigger: push main/develop, PR to main.

## Deployment Strategies

| Strategy | Đặc điểm |
|:---|:---|
| **Blue-Green** | Zero downtime, instant rollback, cần 2x infra |
| **Canary** | 5%→25%→50%→100%, risk thấp |
| **Rolling** | K8s default, replace 1 instance tại 1 thời điểm |

## Production Checklist

```
□ Docker + Compose         □ Health checks
□ CI/CD tự động            □ Backup strategy
□ Staging env              □ SSL/TLS
□ Automated migrations     □ Secrets management
□ Auto-scaling             □ CDN static assets
```
