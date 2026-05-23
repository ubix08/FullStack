# Code Style Rules
> Applied automatically to all `src/**/*.{ts,tsx}` files.

## TypeScript

- **Strict mode required** — `tsconfig.json` must have `"strict": true`
- **No `any`** — use `unknown` and narrow types, or define proper interfaces
- **No non-null assertion (`!`)** unless in test files
- **Explicit return types** on all exported functions
- **Prefer `interface` over `type`** for object shapes; use `type` for unions/intersections
- **Prefer `const` over `let`**; never use `var`
- **Barrel exports** — each domain folder has an `index.ts`

## Imports

```typescript
// Order: 1) Node built-ins  2) External packages  3) Internal @/ aliases  4) Relative
import { readFile } from 'fs/promises'
import { z } from 'zod'
import { db } from '@/lib/db'
import { formatDate } from './utils'
```

- Use path aliases (`@/`) not relative `../../` for cross-domain imports
- Group with blank lines between categories

## Naming

| Entity       | Convention          | Example                    |
|--------------|---------------------|----------------------------|
| Component    | PascalCase          | `UserProfileCard`          |
| Hook         | camelCase + `use`   | `useUserProfile`           |
| Function     | camelCase           | `getUserById`              |
| Variable     | camelCase           | `currentUser`              |
| Constant     | UPPER_SNAKE_CASE    | `MAX_RETRY_COUNT`          |
| Type/Interface| PascalCase         | `UserProfile`              |
| File (component) | kebab-case      | `user-profile-card.tsx`    |
| File (util)  | kebab-case          | `format-date.ts`           |
| Test file    | `*.test.ts`         | `user-profile-card.test.tsx`|

## React / Next.js

- **Server Components by default** — add `'use client'` only when needed
- **Props interface** named `<ComponentName>Props`
- **No inline styles** — Tailwind only; extract to `cn()` utility for conditional classes
- **Loading/error states required** for all async components
- **Suspense boundaries** around async Server Components

```tsx
// ✅ Good
interface UserCardProps {
  user: Pick<User, 'id' | 'name' | 'email'>
  className?: string
}

export function UserCard({ user, className }: UserCardProps) {
  return (
    <div className={cn('rounded-lg border bg-card p-4 shadow-sm', className)}>
      <p className="font-semibold text-card-foreground">{user.name}</p>
      <p className="text-sm text-muted-foreground">{user.email}</p>
    </div>
  )
}
export default UserCard
```

## Error Handling

```typescript
// Always use the project AppError class
import { AppError } from '@/lib/errors'

// API routes
try {
  const result = await riskyOperation()
  return NextResponse.json({ data: result })
} catch (error) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode })
  }
  logger.error('Unexpected error', { error })
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
}
```

## Comments

- **JSDoc** for all exported functions, types, and interfaces
- **Inline comments** for non-obvious logic only
- **No commented-out code** — delete it (git history is your backup)
- **TODO format:** `// TODO(username): description — issue #<n>`
