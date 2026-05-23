# MEMORY.md — Master Memory Index
> Always loaded. Keep under 100 lines. Details in topic files.
> Auto-updated by agents and hooks.

## Routing Table

| Topic                | File                                    |
|----------------------|-----------------------------------------|
| System architecture  | `.claude/memory/architecture.md`        |
| Open tasks           | `.claude/memory/tasks/`                 |
| ADRs                 | `.claude/memory/adrs/`                  |
| Session log          | `.claude/memory/session-log.md`         |
| Deployment history   | `.claude/memory/deploys.md`             |
| Security issues      | `.claude/memory/security-issues.md`     |
| Lessons learned      | `.claude/memory/lessons.md`             |

## Condensed Project Knowledge

> Updated by agents after each major task. High-signal only.

### Stack Decisions
- Database: PostgreSQL via Supabase (connection pooling with PgBouncer)
- ORM: Prisma 5 — all DB access goes through Prisma
- Auth: Supabase Auth JWT — no custom sessions
- Payments: Stripe — webhook handler at `/api/webhooks/stripe`
- Email: Resend + React Email templates
- Background jobs: Trigger.dev
- Deployment: Vercel (frontend + API) + Supabase (DB + storage)

### Known Gotchas
> Agents: add to this list when you discover non-obvious behavior

- Supabase requires `directUrl` (non-pooled) for `prisma migrate deploy`
- Next.js App Router: cookies() must be called in Server Components, not client
- Stripe webhooks require raw request body — don't parse with `req.json()` first
- Prisma doesn't auto-create indexes on FK columns in PostgreSQL — add manually

### Active Experiments
> Remove when resolved

<!-- Add format: - [EXPERIMENT] Description (started: date) -->

### Recurring Anti-Patterns Caught
> Agents: add patterns that keep coming up so we stop repeating them

- Do NOT use `db.user.findUnique()` when you expect the record to exist — use `findUniqueOrThrow()`
- Do NOT return raw Prisma objects from API routes — always transform/select
- Do NOT use `'use client'` on pages that could be Server Components

## Task Counter

Next task ID: `.claude/memory/task-counter.txt`
