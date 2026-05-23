# Database Skill — Prisma + PostgreSQL
> Auto-invoked for tasks in `prisma/`, `src/lib/db/`

## Stack

- **ORM:** Prisma 5
- **Database:** PostgreSQL 16 (production), SQLite (local/test)
- **Migrations:** Prisma Migrate
- **Seeds:** `prisma/seed.ts`
- **Connection:** Supabase Postgres (connection pooling via PgBouncer)

## Schema Conventions

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL") // For migrations, bypasses PgBouncer
}

// ─── Base fields every model should have ──────────────────────────────────────
// id        String   @id @default(cuid())
// createdAt DateTime @default(now())
// updatedAt DateTime @updatedAt

// ─── Naming Conventions ───────────────────────────────────────────────────────
// Models: PascalCase singular (User, BlogPost, OrderItem)
// Fields: camelCase (firstName, createdAt, userId)
// Enums: PascalCase (UserRole, PaymentStatus)
// Relations: name the relation clearly (author User @relation("PostAuthor"))

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String
  role      UserRole @default(MEMBER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  posts     Post[]
  profile   Profile?

  // Indexes
  @@index([email])        // Already unique, but explicit for query clarity
  @@index([role])         // If you filter by role often
  @@map("users")          // Always map to lowercase snake_case table name
}

enum UserRole {
  ADMIN
  MANAGER
  MEMBER
  VIEWER
}

model Post {
  id          String   @id @default(cuid())
  title       String
  content     String?
  published   Boolean  @default(false)
  publishedAt DateTime?
  authorId    String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  author User @relation("PostAuthor", fields: [authorId], references: [id], onDelete: Cascade)

  @@index([authorId])
  @@index([published, publishedAt(sort: Desc)])
  @@map("posts")
}
```

## Query Patterns

```typescript
// Pagination (cursor-based for large datasets)
const users = await db.user.findMany({
  take: perPage + 1, // fetch one extra to determine hasMore
  cursor: cursor ? { id: cursor } : undefined,
  skip: cursor ? 1 : 0,
  orderBy: { createdAt: 'desc' },
})
const hasMore = users.length > perPage
const data = hasMore ? users.slice(0, -1) : users
const nextCursor = hasMore ? data[data.length - 1].id : null

// Select only needed fields (never select *)
const user = await db.user.findUniqueOrThrow({
  where: { id },
  select: { id: true, name: true, email: true, role: true },
})

// Transactions for multi-step writes
const result = await db.$transaction(async (tx) => {
  const user = await tx.user.create({ data: userData })
  await tx.profile.create({ data: { userId: user.id, ...profileData } })
  return user
})

// N+1 prevention with include
const posts = await db.post.findMany({
  include: { author: { select: { id: true, name: true } } },
  where: { published: true },
})
```

## Migration Workflow

```bash
# 1. Edit prisma/schema.prisma
# 2. Create named migration (NEVER use --name with auto-generate in prod)
npx prisma migrate dev --name add_user_profile_table

# 3. Review generated SQL in prisma/migrations/<timestamp>_<name>/migration.sql
# 4. Apply to production
npx prisma migrate deploy  # CI/CD uses this (not dev)

# 5. Never edit migration files after commit
# 6. For data migrations, create a separate migration file:
# prisma/migrations/manual/20240115_backfill_user_roles.ts
```

## Destructive Migration Checklist

Before dropping a column or table:
```
□ Column/table is no longer read in any code path
□ Backup taken (or Supabase PITR confirmed enabled)
□ Migration tested on staging with production-scale data
□ Rollback plan documented
□ Human approval obtained
□ Deploy window chosen (low-traffic period)
```

## Seed Data

```typescript
// prisma/seed.ts
import { PrismaClient, UserRole } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  // Upsert to allow re-running safely
  const admin = await db.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: UserRole.ADMIN,
    },
  })
  console.log('Seeded admin:', admin.id)
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
```

## Performance Rules

- **Index all foreign keys** — Prisma doesn't do this automatically in PostgreSQL
- **Index columns used in `where` filters** in high-traffic queries
- **Avoid `findMany` without `take`** — always paginate
- **Use `select`** to avoid fetching unneeded columns
- **Use `$transaction`** for multi-step writes that must be atomic
- **Explain analyze** slow queries: `db.$queryRaw\`EXPLAIN ANALYZE SELECT ...\``
