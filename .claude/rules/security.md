# Security Rules
> Applied to all files. Security Auditor enforces before every deploy.

## Authentication

- **Supabase Auth JWT** is the sole auth mechanism — no custom sessions
- All API routes MUST call `authenticate()` before touching data
- JWT expiry: 1 hour for access tokens; rotate refresh tokens on use
- MFA enforced for `admin` role accounts

## Authorization (RBAC)

```typescript
// Every route that touches sensitive data:
const user = await authenticate(req)
await authorize(user.id, 'invoices', 'read') // throws 403 if denied

// Role hierarchy: admin > manager > member > viewer
// Define permissions in: src/lib/auth/permissions.ts
```

Permissions matrix must be documented in `docs/permissions.md`.

## Input Validation

- **All** user input goes through Zod schemas — no exceptions
- Sanitize HTML input with DOMPurify before storage
- File uploads: validate MIME type + magic bytes; scan with ClamAV in production
- SQL: Prisma parameterizes all queries — never interpolate user input into raw SQL

## Secrets Management

```bash
# ✅ Correct
const stripeKey = process.env.STRIPE_SECRET_KEY

# ❌ Never
const stripeKey = 'sk_live_abc123'
```

- `.env.local` for local secrets (gitignored)
- `.env.example` contains keys with no values (committed)
- Production secrets in Vercel/AWS Secrets Manager — never in code

## Stripe Webhooks

```typescript
// ALWAYS verify webhook signatures
const event = stripe.webhooks.constructEvent(
  rawBody,
  req.headers.get('stripe-signature')!,
  process.env.STRIPE_WEBHOOK_SECRET!
)
```

## CORS

```typescript
// next.config.js — explicit allowlist only
const allowedOrigins = ['https://yourdomain.com', 'https://app.yourdomain.com']
// Never: Access-Control-Allow-Origin: *  in production
```

## Headers (next.config.js)

```javascript
headers: [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-inline'; ..."
  }
]
```

## Database

- Principle of least privilege: app DB user has SELECT/INSERT/UPDATE/DELETE only
- No DROP/CREATE from app code
- Sensitive columns (PII) encrypted at rest with Prisma field-level encryption
- Audit log table for all admin actions

## Dependency Security

```bash
pnpm audit --audit-level=high  # Block on HIGH or CRITICAL
```

Run in CI; block merges if HIGH/CRITICAL vulnerabilities found.

## Logging — What NOT to Log

```typescript
// ❌ Never log:
logger.info('User signed in', { password: req.body.password })
logger.info('Payment', { cardNumber: card.number })

// ✅ Log references, not values:
logger.info('User signed in', { userId: user.id })
logger.info('Payment created', { paymentIntentId: pi.id, amount: pi.amount })
```

## Security Checklist (Pre-Deploy)

```
□ pnpm audit — no HIGH/CRITICAL
□ All routes have authenticate() call
□ All routes have authorize() call where applicable
□ No secrets in codebase (grep for common patterns)
□ Stripe webhook signature verified
□ CORS allowlist correct for environment
□ Security headers configured
□ Rate limiting on all public endpoints
□ File upload validation in place (if applicable)
□ Admin routes have MFA enforcement
```
