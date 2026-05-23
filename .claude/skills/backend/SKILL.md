# Backend Skill — Next.js Route Handlers + Business Logic
> Auto-invoked for tasks in `src/app/api/`, `src/lib/`

## Stack

- **Runtime:** Node.js 20 LTS (via Next.js)
- **API Layer:** Next.js 14 Route Handlers
- **ORM:** Prisma 5
- **Validation:** Zod
- **Auth:** Supabase Auth (helper: `@supabase/auth-helpers-nextjs`)
- **Email:** Resend SDK
- **Payments:** Stripe SDK
- **Queue:** Trigger.dev (for background jobs)
- **Logging:** Pino
- **Testing:** Vitest + supertest

## Project Structure

```
src/
  app/api/
    users/
      route.ts            ← GET /api/users, POST /api/users
      [id]/
        route.ts          ← GET/PATCH/DELETE /api/users/:id
  lib/
    auth/
      middleware.ts       ← authenticate(), authorize()
      permissions.ts      ← RBAC permission matrix
    db/
      index.ts            ← Prisma client singleton
      utils.ts            ← query helpers
    errors/
      index.ts            ← AppError class
    logger/
      index.ts            ← Pino logger
    payments/
      stripe.ts           ← Stripe singleton + helpers
    email/
      index.ts            ← Resend client + email templates
    storage/
      supabase.ts         ← Supabase storage helpers
    rate-limit/
      index.ts            ← Rate limiting middleware
  types/
    index.ts              ← Shared TypeScript types
```

## Route Handler Template

```typescript
// src/app/api/users/route.ts
import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticate, authorize } from '@/lib/auth/middleware'
import { db } from '@/lib/db'
import { AppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { rateLimit } from '@/lib/rate-limit'

// ─── Schema ───────────────────────────────────────────────────────────────────
const QuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
})

const CreateUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.enum(['admin', 'member', 'viewer']).default('member'),
})

// ─── GET /api/users ───────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    const user = await authenticate(req)
    await authorize(user.id, 'users', 'read')
    await rateLimit(req, { limit: 60, window: '1m' })

    const query = QuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams)
    )
    if (!query.success) {
      return NextResponse.json(
        { error: 'Invalid query params', details: query.error.flatten() },
        { status: 400 }
      )
    }

    const { page, perPage, search } = query.data
    const skip = (page - 1) * perPage

    const [users, total] = await Promise.all([
      db.user.findMany({
        where: search ? { name: { contains: search, mode: 'insensitive' } } : undefined,
        skip,
        take: perPage,
        orderBy: { createdAt: 'desc' },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      }),
      db.user.count(),
    ])

    logger.info('GET /api/users', { userId: user.id, count: users.length })
    return NextResponse.json({
      data: users,
      meta: { page, perPage, total, hasMore: skip + perPage < total },
    })
  } catch (error) {
    return handleError(error)
  }
}

// ─── POST /api/users ──────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const user = await authenticate(req)
    await authorize(user.id, 'users', 'create')

    const body = CreateUserSchema.safeParse(await req.json())
    if (!body.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: body.error.flatten() },
        { status: 400 }
      )
    }

    const existing = await db.user.findUnique({ where: { email: body.data.email } })
    if (existing) {
      return NextResponse.json({ error: 'Email already in use', code: 'CONFLICT' }, { status: 409 })
    }

    const newUser = await db.user.create({
      data: body.data,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    })

    logger.info('POST /api/users — user created', { actorId: user.id, newUserId: newUser.id })
    return NextResponse.json({ data: newUser }, { status: 201 })
  } catch (error) {
    return handleError(error)
  }
}

// ─── Error Handler ────────────────────────────────────────────────────────────
function handleError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    )
  }
  logger.error('Unhandled error in route', { error })
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
}
```

## AppError Class

```typescript
// src/lib/errors/index.ts
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR'
  ) {
    super(message)
    this.name = 'AppError'
  }
}
```

## Prisma Client Singleton

```typescript
// src/lib/db/index.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
```

## Background Jobs (Trigger.dev)

```typescript
// src/trigger/send-welcome-email.ts
import { task } from '@trigger.dev/sdk/v3'
import { sendWelcomeEmail } from '@/lib/email'

export const sendWelcomeEmailTask = task({
  id: 'send-welcome-email',
  run: async ({ userId, email, name }: { userId: string; email: string; name: string }) => {
    await sendWelcomeEmail({ to: email, name })
    return { sent: true }
  },
})
```
