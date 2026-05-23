# Lessons Learned
> Add entries here when an agent discovers something non-obvious. Date each entry.
> This file is read by all agents at session start via MEMORY.md.

## Format

```
### [YYYY-MM-DD] <Short title>
**Context:** What were we doing?
**Problem:** What went wrong or was surprising?
**Solution:** How did we fix/handle it?
**Prevention:** How do we avoid this in the future?
```

---

### [2024-01-15] Supabase requires separate connection URL for migrations
**Context:** Running `prisma migrate deploy` in CI
**Problem:** PgBouncer (connection pooler) doesn't support the extended query protocol that Prisma uses for migrations. Deploy failed silently.
**Solution:** Set `DIRECT_URL` in environment pointing to the non-pooled Supabase connection string, and use it in `schema.prisma` as `directUrl`.
**Prevention:** Always set both `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) in all environments.

### [2024-01-20] Next.js cookies() cannot be called in Client Components
**Context:** Implementing auth helper
**Problem:** Called `cookies()` from `next/headers` in a component marked `'use client'` — threw runtime error.
**Solution:** Move session reading to Server Components or Route Handlers. Client components use `supabase.auth.getSession()` instead.
**Prevention:** If a file has `'use client'`, it cannot import from `next/headers`.

### [2024-01-22] Stripe webhook handler must read raw body before any parsing
**Context:** Setting up Stripe webhooks
**Problem:** Called `req.json()` before `stripe.webhooks.constructEvent()` — signature validation always failed because body was already parsed/re-serialized.
**Solution:** Use `await req.text()` to get raw body, pass to `constructEvent`, then parse if needed.
**Prevention:** Never parse Stripe webhook body before signature verification. See skills/payments/SKILL.md.
