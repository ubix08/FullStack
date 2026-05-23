# Testing Rules
> Applied to all `**/*.test.{ts,tsx}` and `**/*.spec.{ts,tsx}` files, and `e2e/**/*.ts`.

## Philosophy

- **Test behavior, not implementation** — tests should survive refactors
- **Arrange / Act / Assert** structure in every test
- **One assertion per test** for unit tests; broader for integration
- **Fast by default** — unit tests must complete in < 50ms each

## Coverage Requirements

| Layer        | Minimum Coverage | Target    |
|--------------|-----------------|-----------|
| `src/lib/`   | 90%             | 95%+      |
| `src/app/api/` | 80%           | 90%+      |
| `src/components/` | 70%        | 80%+      |
| `src/hooks/` | 80%             | 90%+      |

CI fails if coverage drops below minimums.

## Test Types and Locations

```
src/
  lib/
    payments/
      stripe.ts
      stripe.test.ts        ← unit test (same folder)
  app/
    api/
      users/
        route.ts
        route.test.ts        ← integration test (same folder)
  components/
    user-card/
      user-card.tsx
      user-card.test.tsx     ← component test (same folder)
e2e/
  auth.spec.ts               ← Playwright E2E
  checkout.spec.ts
```

## Unit Tests (Vitest)

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { formatCurrency } from './format-currency'

describe('formatCurrency', () => {
  it('formats USD with default locale', () => {
    expect(formatCurrency(1000, 'USD')).toBe('$1,000.00')
  })

  it('returns "$0.00" for zero', () => {
    expect(formatCurrency(0, 'USD')).toBe('$0.00')
  })

  it('throws for negative amounts', () => {
    expect(() => formatCurrency(-1, 'USD')).toThrow('Amount must be non-negative')
  })
})
```

## Integration Tests (Vitest + testcontainers or msw)

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createTestClient } from '@/test/helpers'
import { setupMockDB } from '@/test/db'

describe('GET /api/users/[id]', () => {
  let client: ReturnType<typeof createTestClient>

  beforeAll(async () => {
    await setupMockDB()
    client = createTestClient()
  })

  it('returns user for valid ID', async () => {
    const res = await client.get('/api/users/test-user-id')
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ id: 'test-user-id' })
  })

  it('returns 404 for unknown ID', async () => {
    const res = await client.get('/api/users/nonexistent')
    expect(res.status).toBe(404)
  })

  it('returns 401 when not authenticated', async () => {
    const res = await client.get('/api/users/test-user-id', { auth: false })
    expect(res.status).toBe(401)
  })
})
```

## Component Tests (React Testing Library)

```typescript
import { render, screen, userEvent } from '@/test/helpers'
import { UserCard } from './user-card'

const mockUser = { id: '1', name: 'Alice', email: 'alice@example.com' }

describe('UserCard', () => {
  it('displays user name and email', () => {
    render(<UserCard user={mockUser} />)
    expect(screen.getByText('Alice')).toBeInTheDocument()
    expect(screen.getByText('alice@example.com')).toBeInTheDocument()
  })
})
```

## E2E Tests (Playwright)

```typescript
import { test, expect } from '@playwright/test'

test('user can sign in and reach dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('alice@example.com')
  await page.getByLabel('Password').fill('test-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
})
```

## Mocking Rules

- **External HTTP** — use `msw` (Mock Service Worker); never make real network calls
- **Database** — use in-memory SQLite via Prisma for unit; testcontainers for integration
- **Time** — use `vi.useFakeTimers()` for date-dependent logic
- **Stripe** — mock with `stripe-mock` or fixtures; never hit live Stripe in tests
- **File system** — use `memfs` for file operation tests

## CI Requirements

```bash
pnpm test:unit        # Vitest unit tests, must pass
pnpm test:integration # Vitest integration tests, must pass
pnpm test:e2e         # Playwright E2E, must pass on CI
pnpm test:coverage    # Coverage report, must meet thresholds
```

All four commands must exit 0 before a PR can merge.
