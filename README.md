# World-Class Claude Code Agent Template
### Autonomous Full-Stack Web Application Generation

A production-ready Claude Code agent framework that rivals Bolt.new, Lovable, and Replit Agent — with greater transparency, extensibility, and developer control.

---

## 🚀 What This Template Gives You

| Capability                | This Template | Bolt.new | Lovable | Vercel v0 |
|---------------------------|:---:|:---:|:---:|:---:|
| Full-stack generation     | ✅  | ✅  | ✅  | ❌ |
| Multi-agent orchestration | ✅  | ❌  | ❌  | ❌ |
| TDD enforcement           | ✅  | ❌  | ❌  | ❌ |
| Security auditing         | ✅  | ❌  | ❌  | ❌ |
| RBAC out of the box       | ✅  | ❌  | ❌  | ❌ |
| Stripe + webhooks         | ✅  | ✅  | ✅  | ❌ |
| Memory / context system   | ✅  | ❌  | ❌  | ❌ |
| Deployment pipeline       | ✅  | ✅  | ✅  | ✅ |
| Open-source / composable  | ✅  | ❌  | ❌  | ❌ |

---

## 📁 Repository Structure

```
.
├── CLAUDE.md                    # Primary AI context — read this first
├── AGENTS.md                    # Agent personas and behavioral contracts
├── .claude/
│   ├── settings.json            # Model tiers, permissions, hooks config
│   ├── .mcp.json                # MCP server integrations
│   ├── agents/                  # 11 specialized agent definitions
│   │   ├── planner.md
│   │   ├── architect.md
│   │   ├── reviewer.md
│   │   ├── security-auditor.md
│   │   ├── tester.md
│   │   └── deployment-engineer.md
│   ├── rules/                   # Path-scoped coding standards
│   │   ├── code-style.md
│   │   ├── testing.md
│   │   ├── api-conventions.md
│   │   └── security.md
│   ├── skills/                  # Domain knowledge (auto-invoked)
│   │   ├── frontend/SKILL.md    # Next.js 14, React, Tailwind, shadcn/ui
│   │   ├── backend/SKILL.md     # Route handlers, Zod, error handling
│   │   ├── db/SKILL.md          # Prisma, migrations, query patterns
│   │   ├── auth/SKILL.md        # Supabase Auth, RBAC
│   │   ├── payments/SKILL.md    # Stripe, webhooks
│   │   ├── storage/SKILL.md     # Supabase Storage
│   │   ├── email/SKILL.md       # Resend, React Email
│   │   └── deployment/SKILL.md  # Vercel, GitHub Actions
│   ├── commands/                # Slash command definitions
│   │   ├── review.md
│   │   ├── deploy.md
│   │   ├── build-feature.md
│   │   └── memory-compact.md
│   ├── hooks/                   # Lifecycle automation
│   │   ├── pretooluse.sh        # Security guard, blocks destructive ops
│   │   ├── sessionstart.sh      # Context priming, status display
│   │   ├── posttooluse.sh       # Tracking
│   │   └── sessionend.sh        # Log rotation, state update
│   ├── memory/                  # Persistent agent memory
│   │   ├── MEMORY.md            # Master index (always loaded)
│   │   ├── architecture.md      # System design and ADRs
│   │   ├── lessons.md           # Hard-won learnings
│   │   ├── tasks/               # Task files (TASK-NNN.md)
│   │   └── adrs/                # Architecture Decision Records
│   └── teams/
│       └── fullstack-team.json  # Parallel agent team topology
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── users/           # CRUD user management
│   │   │   ├── billing/         # Stripe checkout + portal
│   │   │   ├── webhooks/stripe/ # Webhook handler (signature verified)
│   │   │   ├── upload/avatar/   # File upload with validation
│   │   │   └── health/          # Health check endpoint
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── lib/
│   │   ├── auth/middleware.ts   # authenticate() + authorize() + RBAC
│   │   ├── db/index.ts          # Prisma singleton
│   │   ├── errors/index.ts      # AppError + factory methods
│   │   ├── logger/index.ts      # Pino logger
│   │   ├── payments/stripe.ts   # Stripe client
│   │   ├── email/               # Resend + React Email templates
│   │   ├── storage/supabase.ts  # Supabase Storage helpers
│   │   ├── rate-limit/index.ts  # Request rate limiting
│   │   └── utils.ts             # cn(), formatDate(), slugify()...
│   ├── components/
│   │   ├── common/providers.tsx # QueryClient + providers
│   │   └── features/users/      # UserCard + tests
│   ├── middleware.ts             # Next.js auth middleware
│   ├── test/                    # Test utilities and helpers
│   └── types/index.ts           # Canonical shared TypeScript types
│
├── prisma/
│   ├── schema.prisma            # Full schema: User, Post, Subscription, Team, AuditLog
│   └── seed.ts                  # Idempotent seed data
│
├── e2e/                         # Playwright E2E tests
├── .github/workflows/ci.yml     # Full CI pipeline
├── .env.example                 # All required env vars documented
├── package.json                 # All dependencies pinned
├── tsconfig.json                # Strict TypeScript
├── tailwind.config.ts           # Design tokens
├── vitest.config.ts             # Coverage thresholds
└── playwright.config.ts         # E2E configuration
```

---

## 🏁 Quick Start

### 1. Prerequisites

```bash
node >= 20
pnpm >= 9
```

### 2. Clone and install

```bash
git clone <this-repo> my-app
cd my-app
pnpm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
# Fill in: DATABASE_URL, DIRECT_URL, Supabase keys, Stripe keys, RESEND_API_KEY
```

### 4. Set up the database

```bash
npx prisma migrate dev --name init
npx prisma generate
pnpm db:seed
```

### 5. Start development

```bash
pnpm dev
```

### 6. Open Claude Code and start building

```bash
claude  # Opens Claude Code in this directory
```

Then use slash commands:
```
/plan "Add user profile page with avatar upload"
/build-feature "Implement team invitations via email"
/review
/deploy-staging
```

---

## 🤖 Agent Team

| Agent              | Model           | Role                                    |
|--------------------|-----------------|------------------------------------------|
| Planner            | claude-opus-4-5 | Decomposes features into task trees      |
| Architect          | claude-opus-4-5 | System design + ADRs                    |
| Frontend Dev       | claude-sonnet-4-5 | React, Next.js, Tailwind, shadcn/ui    |
| Backend Dev        | claude-sonnet-4-5 | API routes, business logic, Zod         |
| DB Architect       | claude-sonnet-4-5 | Prisma schema, migrations, indexes      |
| Tester             | claude-sonnet-4-5 | Unit, integration, E2E tests            |
| Reviewer           | claude-opus-4-5 | Code quality, standards enforcement     |
| Security Auditor   | claude-opus-4-5 | RBAC, OWASP, secrets, vulnerabilities   |
| Deployment Eng.    | claude-haiku-4-5 | CI/CD, Vercel, migrations               |
| Doc Writer         | claude-sonnet-4-5 | Docs, README, API reference             |
| Product Manager    | claude-sonnet-4-5 | Requirements, acceptance criteria       |

---

## 🔒 Security Model

Every API route enforces this pattern:

```typescript
const user = await authenticate(req)   // 401 if not logged in
await authorize(user.id, 'users', 'read')  // 403 if wrong role
```

The Security Auditor agent scans for violations before every deploy.

---

## 📊 Quality Gates

| Gate             | Check                          | Blocks |
|------------------|--------------------------------|--------|
| TypeScript       | `pnpm typecheck` — 0 errors    | PR merge |
| Lint             | `pnpm lint` — 0 errors         | PR merge |
| Unit tests       | All passing                    | PR merge |
| Coverage         | ≥ 80% lines/functions          | PR merge |
| Security audit   | No HIGH/CRITICAL vulns         | Deploy  |
| Reviewer         | Agent approval                 | Deploy  |
| Human approval   | Explicit confirm prompt        | Prod deploy |

---

## 🧠 Memory System

```
.claude/memory/
  MEMORY.md          ← Always loaded — condensed knowledge + routing table
  architecture.md    ← System design, ADR index
  lessons.md         ← Non-obvious gotchas discovered during development
  tasks/TASK-NNN.md  ← Individual task files with acceptance criteria
  adrs/ADR-NNN.md    ← Architecture Decision Records
  session-log.md     ← Auto-rotating session log (archived at 500+ lines)
  archive/           ← Compacted old memory
```

Run `/memory-compact` when context feels heavy.

---

## 🛠️ Tech Stack

| Layer        | Technology                                |
|--------------|-------------------------------------------|
| Framework    | Next.js 14 (App Router)                   |
| Language     | TypeScript 5 (strict)                     |
| Styling      | Tailwind CSS + shadcn/ui                  |
| Database     | PostgreSQL (Supabase)                     |
| ORM          | Prisma 5                                  |
| Auth         | Supabase Auth                             |
| Storage      | Supabase Storage                          |
| Payments     | Stripe                                    |
| Email        | Resend + React Email                      |
| Background   | Trigger.dev                               |
| Testing      | Vitest + React Testing Library + Playwright |
| CI/CD        | GitHub Actions + Vercel                   |

---

## 📖 Documentation

- [Architecture](./docs/architecture.md)
- [API Reference](./docs/api.md)
- [Contributing](./docs/contributing.md)
- [Security Policy](./SECURITY.md)
# FullStack
# FullStack
