# CLAUDE.md — World-Class Full-Stack Agent Framework
> Last updated: auto-managed by hooks. Manual edits welcome.

---

## 🧭 Project Overview

This is the **canonical AI context file** for this full-stack project. Every agent, subagent, and team member reads this file at session start. Keep it focused and under 200 lines. Details live in `.claude/rules/`, `.claude/skills/`, and `.claude/memory/`.

**App:** <!-- e.g., "SaaS dashboard for team time-tracking" -->
**Stack:** <!-- e.g., "Next.js 14 · TypeScript · Prisma · PostgreSQL · Tailwind CSS · Supabase · Stripe" -->
**Stage:** <!-- planning | scaffolding | development | testing | production -->
**Repo:** <!-- e.g., https://github.com/org/repo -->

---

## ⚡ Quick Commands

| Slash Command         | Effect                                              |
|-----------------------|-----------------------------------------------------|
| `/plan`               | Planner agent decomposes next feature               |
| `/architect`          | Architect reviews and updates system design         |
| `/build-feature`      | Full build loop: plan → code → test → review        |
| `/review`             | Reviewer + security audit on current branch         |
| `/deploy-staging`     | Deploy to staging environment                       |
| `/deploy-prod`        | Deploy to production (approval required)            |
| `/test`               | Run full test suite and report results              |
| `/db-migrate`         | Generate and apply pending DB migrations            |
| `/security-audit`     | Full security scan: RBAC · deps · secrets           |
| `/memory-compact`     | Archive old memory, prune logs                      |
| `/status`             | Print current project state and open tasks          |

---

## 🏗️ Architecture

> See `.claude/memory/architecture.md` for diagrams and ADRs.

- **Frontend:** `src/app/` — Next.js 14 App Router + React Server Components
- **API Layer:** `src/app/api/` — Route handlers; auth via middleware
- **Business Logic:** `src/lib/` — Pure TS, no framework dependencies
- **Database:** `prisma/schema.prisma` — Prisma ORM, PostgreSQL
- **Auth:** Supabase Auth (JWT) — see `src/lib/auth/`
- **Payments:** Stripe — see `src/lib/payments/`
- **Storage:** Supabase Storage — see `src/lib/storage/`
- **Email:** Resend — see `src/lib/email/`
- **State:** Zustand (client) · React Query (server)

---

## 📐 Conventions (Non-Negotiable)

1. **TypeScript strict mode** everywhere — no `any`, no `ts-ignore`
2. **Test before merge** — every PR must have passing tests
3. **Plan before execute** — agents create a plan file before writing code
4. **Verify after complete** — run tests and lint after every task
5. **No secrets in code** — use environment variables; see `.env.example`
6. **Single responsibility** — each file owns one domain concept
7. **Prisma for all DB** — no raw SQL except in migrations
8. **Error boundaries** — every async operation has typed error handling
9. **Zod for all I/O** — validate all API inputs and external data
10. **Semantic commits** — `feat:`, `fix:`, `chore:`, `docs:`, `test:`

---

## 🚦 Agent Routing

| Task Type               | Primary Agent         | Supporting Agents          |
|-------------------------|-----------------------|----------------------------|
| Feature planning        | Planner               | Product Manager            |
| System design           | Architect             | Planner                    |
| UI components           | Frontend Dev          | Designer Reviewer          |
| API endpoints           | Backend Dev           | DB Architect               |
| Database schema         | DB Architect          | Backend Dev                |
| Authentication          | Backend Dev           | Security Auditor           |
| Payments integration    | Backend Dev           | Security Auditor           |
| Test suite              | Tester                | Backend Dev / Frontend Dev |
| Code review             | Reviewer              | Security Auditor           |
| Security scan           | Security Auditor      | Reviewer                   |
| Deployment              | Deployment Engineer   | Reviewer                   |
| Documentation           | Doc Writer            | Product Manager            |

---

## 🔒 Guardrails (Always Enforced by Hooks)

- **NEVER** delete migration files
- **NEVER** commit `.env` or secrets
- **NEVER** modify `prisma/migrations/` directly
- **NEVER** skip tests before deploy
- **ALWAYS** get human approval for production deploys
- **ALWAYS** create a plan before writing new features
- **ALWAYS** run `pnpm lint && pnpm typecheck` before marking done

---

## 📋 Current Project State

> Auto-updated by `/status` command and SessionEnd hook.

```
OPEN_TASKS: []
IN_PROGRESS: []
BLOCKED: []
LAST_DEPLOY: never
TEST_STATUS: unknown
```

---

## 📚 Further Reading

- Architecture decisions → `.claude/memory/architecture.md`
- API conventions → `.claude/rules/api-conventions.md`
- Code style → `.claude/rules/code-style.md`
- Testing standards → `.claude/rules/testing.md`
- Security standards → `.claude/rules/security.md`
- Agent personas → `AGENTS.md`
- Memory index → `.claude/memory/MEMORY.md`
