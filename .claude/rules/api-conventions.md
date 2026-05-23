# API Conventions
> Applied to all `src/app/api/**/*.ts` files.

## URL Design

```
GET    /api/users              → list users (paginated)
GET    /api/users/:id          → get user by ID
POST   /api/users              → create user
PATCH  /api/users/:id          → update user (partial)
DELETE /api/users/:id          → delete user

GET    /api/users/:id/posts    → nested resource list
POST   /api/users/:id/posts    → create nested resource
```

- **Plural nouns** for collections
- **No verbs** in URLs — use HTTP method for action
- **kebab-case** for multi-word segments: `/api/blog-posts`
- **API version** in header, not URL: `API-Version: 2024-01`

## Request Validation (Zod)

```typescript
// Always define schemas at the top of route files
const CreateUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  role: z.enum(['admin', 'member', 'viewer']).default('member'),
})

// Parse and fail fast
const body = CreateUserSchema.safeParse(await req.json())
if (!body.success) {
  return NextResponse.json(
    { error: 'Validation failed', details: body.error.flatten() },
    { status: 400 }
  )
}
```

## Response Envelope

All API responses use this envelope:

```typescript
// Success
{ "data": <payload>, "meta": { "page": 1, "total": 42 } }

// Error
{ "error": "Human-readable message", "code": "MACHINE_CODE", "details": {} }

// List
{ "data": [...], "meta": { "page": 1, "perPage": 20, "total": 100, "hasMore": true } }
```

## HTTP Status Codes

| Situation                    | Status |
|------------------------------|--------|
| Success (GET, PATCH)         | 200    |
| Created (POST)               | 201    |
| No content (DELETE)          | 204    |
| Validation error             | 400    |
| Unauthenticated              | 401    |
| Unauthorized (RBAC)          | 403    |
| Not found                    | 404    |
| Conflict (duplicate)         | 409    |
| Rate limited                 | 429    |
| Server error                 | 500    |

## Authentication Middleware

```typescript
// src/lib/auth/middleware.ts
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { AppError } from '@/lib/errors'

export async function authenticate(req: Request) {
  const supabase = createRouteHandlerClient({ cookies })
  const { data: { session }, error } = await supabase.auth.getSession()
  if (!session || error) throw new AppError('Unauthorized', 401, 'UNAUTHORIZED')
  return session.user
}

export async function authorize(userId: string, resource: string, action: string) {
  const allowed = await checkPermission(userId, resource, action)
  if (!allowed) throw new AppError('Forbidden', 403, 'FORBIDDEN')
}
```

## Rate Limiting

```typescript
// Apply to all public endpoints
import { rateLimit } from '@/lib/rate-limit'

export async function POST(req: Request) {
  await rateLimit(req, { limit: 10, window: '1m' })
  // ...
}
```

## Pagination Pattern

```typescript
const PaginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().optional(),
})

// Use cursor-based pagination for large collections
const { page, perPage } = PaginationSchema.parse(
  Object.fromEntries(new URL(req.url).searchParams)
)
const skip = (page - 1) * perPage
```

## Caching Headers

```typescript
// For GET endpoints with stable data
return NextResponse.json(data, {
  headers: {
    'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
  },
})

// For private/user-specific data
return NextResponse.json(data, {
  headers: { 'Cache-Control': 'private, no-cache' },
})
```

## Logging

```typescript
import { logger } from '@/lib/logger'

// Always log at entry and on error
logger.info('POST /api/users', { userId: user.id })
logger.error('Failed to create user', { error, userId: user.id })
```
