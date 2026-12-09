# Testing Strategy

## Testing Pyramid

```
E2E   (~10%) — Playwright/Cypress — Critical user flows
Integ (~20%) — Supertest/MSW     — API + Components + DB  
Unit  (~70%) — Jest/Vitest       — Business logic
```

## Unit Test — AAA Pattern

```typescript
it('should apply discount correctly', () => {
  // Arrange
  const items = [{ price: 1000, qty: 1 }];
  // Act
  const total = calculateTotal(items, { type: 'PERCENT', value: 10 });
  // Assert
  expect(total).toBe(900);
});
```

**Naming**: `should <expected> when <condition>`
**Test**: Business logic, edge cases, error paths. **Skip**: Framework code, getters, 3rd party lib.
**Mock**: External boundaries only (DB, API, email). Không mock data structures.

## Integration Test

```typescript
// Backend: Test API endpoint với real DB
it('POST /users → 201', async () => {
  const res = await request(app).post('/users').send({ email, name, password });
  expect(res.status).toBe(201);
  expect(res.body.data.email).toBe(email);
});

// Frontend: Test component với mocked API (MSW)
it('displays user after loading', async () => {
  server.use(http.get('/users/123', () => HttpResponse.json({ data: user })));
  render(<UserProfile userId="123" />);
  await waitFor(() => expect(screen.getByText('John')).toBeVisible());
});
```

## E2E Test

```typescript
test('user can login and see dashboard', async ({ page }) => {
  await page.goto('/login');
  await page.fill('[name="email"]', 'test@example.com');
  await page.fill('[name="password"]', 'Pass123!');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL('/dashboard');
});
```

## Load Test (k6)

```javascript
export const options = {
  stages: [{ duration: '5m', target: 100 }],
  thresholds: { http_req_duration: ['p(95)<500'], http_req_failed: ['rate<0.01'] },
};
```

## Checklist

```
□ Unit: Business logic >80% coverage     □ E2E: Critical flows
□ Integration: API + DB + Auth           □ Load: Expected traffic
□ Contract tests (FE↔BE song song)       □ CI integration
```

## ❌ Anti-patterns

Không: Test implementation details | 100% coverage obsession | No cleanup between tests | Slow tests | Flaky tests tolerated | Snapshot everything
