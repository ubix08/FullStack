# Deployment Skill — Vercel + GitHub Actions + Supabase
> Auto-invoked for deploy tasks, CI/CD changes, and environment config.

## Deployment Architecture

```
GitHub (main branch)
    │
    ├─► GitHub Actions CI
    │       ├─ pnpm install
    │       ├─ pnpm typecheck
    │       ├─ pnpm lint
    │       ├─ pnpm test
    │       └─ pnpm build
    │
    └─► Vercel (auto-deploy on merge)
            ├─ Build: next build
            ├─ Migrate: npx prisma migrate deploy
            └─ Health check: /api/health
```

## GitHub Actions CI

```yaml
# .github/workflows/ci.yml
name: CI

on:
  pull_request:
    branches: [main, develop]
  push:
    branches: [main]

jobs:
  quality:
    name: Quality Checks
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Type check
        run: pnpm typecheck

      - name: Lint
        run: pnpm lint

      - name: Unit & integration tests
        run: pnpm test:ci
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}

      - name: Coverage check
        run: pnpm test:coverage

      - name: Security audit
        run: pnpm audit --audit-level=high

      - name: Build
        run: pnpm build
        env:
          DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}

  e2e:
    name: E2E Tests
    needs: quality
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v3
        with: { version: 9 }
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - run: pnpm install --frozen-lockfile
      - run: npx playwright install --with-deps chromium
      - name: Run E2E
        run: pnpm test:e2e
        env:
          BASE_URL: ${{ secrets.STAGING_URL }}
```

## Deployment Checklist (Pre-Production)

```
□ All CI checks passing (typecheck, lint, tests, build)
□ Security audit — no HIGH/CRITICAL vulnerabilities
□ Reviewer has approved PR
□ Security Auditor has signed off
□ DB migrations tested on staging with production-scale data
□ Environment variables verified for target environment
□ Stripe webhook updated to production endpoint (if applicable)
□ Rollback plan documented
□ Human approval obtained for production deploy
□ Deployment window: low-traffic period selected
```

## Zero-Downtime DB Migration Strategy

```bash
# For destructive changes:
# 1. Deploy code that reads BOTH old and new column/table
# 2. Migrate DB (additive step — add new, keep old)
# 3. Deploy code that writes to new column
# 4. Backfill data
# 5. Deploy code that no longer reads old column
# 6. Drop old column in separate migration

# For non-destructive (adding columns, tables):
npx prisma migrate deploy  # Safe to run anytime
```

## Environment Variables Reference

```bash
# .env.example — committed (no values)
# .env.local   — local dev (gitignored)
# Vercel env   — staging/production

# Core
DATABASE_URL=               # PostgreSQL connection string (pooled)
DIRECT_URL=                 # PostgreSQL direct (for migrations)
NEXT_PUBLIC_APP_URL=        # https://yourapp.com

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=   # Server-only, never NEXT_PUBLIC_

# Stripe
STRIPE_SECRET_KEY=           # sk_live_... or sk_test_...
STRIPE_WEBHOOK_SECRET=       # whsec_...
STRIPE_PRICE_STARTER_MONTHLY=
STRIPE_PRICE_PRO_MONTHLY=
STRIPE_PRICE_PRO_ANNUAL=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=

# Email
RESEND_API_KEY=

# Optional
TRIGGER_SECRET_KEY=          # Background jobs
BRAVE_API_KEY=               # Web search MCP
```

## Health Check Endpoint

```typescript
// src/app/api/health/route.ts
import { db } from '@/lib/db'

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`
    return Response.json({ status: 'ok', db: 'connected', ts: new Date().toISOString() })
  } catch {
    return Response.json({ status: 'error', db: 'disconnected' }, { status: 503 })
  }
}
```

## Deploy Log (auto-updated by Deployment Engineer)

```markdown
<!-- .claude/memory/deploys.md -->
| Date       | Version | Environment | Deployed By   | Notes                    |
|------------|---------|-------------|---------------|--------------------------|
| 2024-01-15 | v1.2.3  | production  | deploy-agent  | Added payment webhooks   |
```
