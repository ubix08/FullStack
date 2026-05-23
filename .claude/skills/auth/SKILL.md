# Auth Skill — Supabase Auth + Next.js
> Auto-invoked for tasks touching authentication, sessions, or RBAC.

## Architecture

```
Browser ──JWT──► Next.js Middleware ──verify──► Route Handler
                        │
                  Supabase Auth (JWT issuer)
                        │
                  PostgreSQL (user profiles, roles)
```

## Setup

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createSupabaseServerClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookies().getAll(), setAll: (c) => c.forEach(({ name, value, options }) => cookies().set(name, value, options)) } }
  )
}

// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

## Middleware (Next.js)

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => request.cookies.getAll(), setAll: (cookies) => { cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) } } }
  )

  const { data: { session } } = await supabase.auth.getSession()
  const protectedRoutes = ['/dashboard', '/api/']
  const isProtected = protectedRoutes.some(r => request.nextUrl.pathname.startsWith(r))

  if (isProtected && !session) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  return response
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
```

## RBAC Permission Matrix

```typescript
// src/lib/auth/permissions.ts
type Resource = 'users' | 'posts' | 'settings' | 'billing' | 'reports'
type Action = 'create' | 'read' | 'update' | 'delete' | 'admin'
type Role = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER'

const PERMISSIONS: Record<Role, Record<Resource, Action[]>> = {
  ADMIN:   { users: ['create','read','update','delete','admin'], posts: ['create','read','update','delete'], settings: ['read','update','admin'], billing: ['read','update','admin'], reports: ['read','admin'] },
  MANAGER: { users: ['read','update'], posts: ['create','read','update','delete'], settings: ['read'], billing: ['read'], reports: ['read'] },
  MEMBER:  { users: ['read'], posts: ['create','read','update'], settings: [], billing: [], reports: [] },
  VIEWER:  { users: ['read'], posts: ['read'], settings: [], billing: [], reports: ['read'] },
}

export async function checkPermission(userId: string, resource: Resource, action: Action): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true } })
  if (!user) return false
  return PERMISSIONS[user.role as Role]?.[resource]?.includes(action) ?? false
}
```

## Sign-In / Sign-Up Pages

```tsx
// src/app/(auth)/login/page.tsx
'use client'
import { supabase } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()

  async function handleLogin(formData: FormData) {
    const { error } = await supabase.auth.signInWithPassword({
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    })
    if (error) { /* show error */ return }
    router.push('/dashboard')
  }
  // ... form JSX
}
```

## Social Auth (OAuth)

```typescript
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: { redirectTo: `${window.location.origin}/auth/callback` }
})
```

## Auth Callback Route

```typescript
// src/app/auth/callback/route.ts
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  if (code) {
    const supabase = createSupabaseServerClient()
    await supabase.auth.exchangeCodeForSession(code)
  }
  return NextResponse.redirect(new URL('/dashboard', request.url))
}
```
