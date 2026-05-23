# Frontend Skill — Next.js 14 + React + Tailwind CSS
> Auto-invoked for tasks in `src/app/`, `src/components/`, `src/hooks/`

## Stack

- **Framework:** Next.js 14 App Router (React 18)
- **Styling:** Tailwind CSS v3 + shadcn/ui component library
- **Forms:** react-hook-form + zod resolvers
- **State (client):** Zustand
- **State (server):** React Query (TanStack Query v5)
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Testing:** Vitest + React Testing Library + Playwright

## File Structure

```
src/
  app/
    (auth)/             ← route groups (no URL segment)
      login/page.tsx
      register/page.tsx
    (dashboard)/
      layout.tsx        ← dashboard shell
      page.tsx          ← dashboard home
      settings/page.tsx
    api/                ← route handlers
    layout.tsx          ← root layout (fonts, providers)
    globals.css
  components/
    ui/                 ← shadcn/ui primitives (never edit directly)
    common/             ← shared app components
    features/           ← feature-specific components
      users/
        user-card.tsx
        user-card.test.tsx
        user-list.tsx
  hooks/
    use-user.ts
    use-auth.ts
  lib/
    utils.ts            ← cn(), formatDate(), etc.
```

## Component Template

```tsx
/**
 * UserCard — displays user info in a card layout.
 * Used in: dashboard, admin panel
 */
'use client' // Only if needed — prefer Server Components

import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import type { User } from '@/types'

interface UserCardProps {
  user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'avatarUrl'>
  className?: string
  onSelect?: (userId: string) => void
}

export function UserCard({ user, className, onSelect }: UserCardProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm',
        'transition-colors hover:bg-accent/50',
        onSelect && 'cursor-pointer',
        className
      )}
      onClick={() => onSelect?.(user.id)}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
    >
      <Avatar>
        <AvatarImage src={user.avatarUrl} alt={user.name} />
        <AvatarFallback>{user.name.slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-card-foreground">{user.name}</p>
        <p className="truncate text-sm text-muted-foreground">{user.email}</p>
      </div>
      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
        {user.role}
      </Badge>
    </div>
  )
}
export default UserCard
```

## Form Pattern (react-hook-form + zod)

```tsx
'use client'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
})

type FormData = z.infer<typeof schema>

export function CreateUserForm({ onSuccess }: { onSuccess: () => void }) {
  const form = useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    if (!res.ok) {
      form.setError('root', { message: 'Failed to create user' })
      return
    }
    onSuccess()
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl><Input placeholder="Alice" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {/* ... email field */}
        {form.formState.errors.root && (
          <p className="text-sm text-destructive">{form.formState.errors.root.message}</p>
        )}
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Creating…' : 'Create User'}
        </Button>
      </form>
    </Form>
  )
}
```

## Data Fetching (React Query + Server Components)

```typescript
// Server Component (preferred — no client bundle)
// src/app/(dashboard)/users/page.tsx
import { db } from '@/lib/db'

export default async function UsersPage() {
  const users = await db.user.findMany({ orderBy: { createdAt: 'desc' } })
  return <UserList users={users} />
}

// Client Component with React Query (for interactive data)
'use client'
import { useQuery } from '@tanstack/react-query'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => fetch('/api/users').then(r => r.json()),
    staleTime: 60_000,
  })
}
```

## Accessibility Checklist

- [ ] All interactive elements have keyboard focus styles
- [ ] Color contrast ≥ 4.5:1 for normal text, 3:1 for large text
- [ ] Images have meaningful `alt` text
- [ ] Forms have associated `<label>` elements
- [ ] Modals trap focus and restore on close
- [ ] Loading states announced with `aria-live`
