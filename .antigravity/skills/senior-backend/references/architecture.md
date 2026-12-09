# Backend Architecture & Patterns

## So sánh Patterns

| Pattern | Phù hợp | Ưu | Nhược |
|:---|:---|:---|:---|
| **Modular Monolith** ✅ | Default, 80% cases | Clear boundaries, deploy đơn giản | Shared DB |
| Layered | CRUD, MVP | Đơn giản | Tight coupling |
| Clean/Hexagonal | Domain phức tạp | Isolated logic, testable | Nhiều boilerplate |
| Microservices | Team >20, scale riêng | Deploy độc lập | Distributed complexity |

## Layer Rules

```
Controller → Service → Repository → Database
HTTP/Validation → Business Logic → Data Access → Infrastructure
```

- Controller KHÔNG gọi Repository trực tiếp
- Service KHÔNG trả HTTP status codes
- Repository KHÔNG chứa business logic

## Project Structure (đa nền tảng)

```
# NestJS                    # FastAPI                    # Spring Boot
src/modules/<feature>/      app/api/v1/endpoints/        src/modules/<feature>/
  controllers/                services/                    controller/
  services/                   repositories/                service/
  repositories/               schemas/ (DTOs)              repository/
  entities/                   models/                      entity/
  dto/                        tests/                       dto/
  tests/
```

## Design Patterns

| Pattern | Khi nào |
|:---|:---|
| **Repository** | Encapsulate data access, swap DB dễ |
| **DTO** | Input ≠ Entity ≠ Response. Không expose entity ra API |
| **Middleware** | Auth → RateLimit → Validation → Handler → Error |
| **Event-Driven** | Loose coupling: OrderService emit → Email/Inventory listen |

## ❌ Anti-patterns

Không: Smart Controller (logic trong controller) | Anemic Domain (entity chỉ có data) | Distributed Monolith | Premature Abstraction
