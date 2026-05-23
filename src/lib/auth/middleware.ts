import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { Errors } from '@/lib/errors'
import { logger } from '@/lib/logger'

export type Resource =
  | 'users'
  | 'posts'
  | 'settings'
  | 'billing'
  | 'teams'
  | 'reports'
  | 'admin'

export type Action = 'create' | 'read' | 'update' | 'delete' | 'admin'
export type Role = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER'

// ─── RBAC Permission Matrix ────────────────────────────────────────────────────
const PERMISSIONS: Record<Role, Partial<Record<Resource, Action[]>>> = {
  ADMIN: {
    users:    ['create', 'read', 'update', 'delete', 'admin'],
    posts:    ['create', 'read', 'update', 'delete', 'admin'],
    settings: ['read', 'update', 'admin'],
    billing:  ['read', 'update', 'admin'],
    teams:    ['create', 'read', 'update', 'delete', 'admin'],
    reports:  ['read', 'admin'],
    admin:    ['read', 'update', 'admin'],
  },
  MANAGER: {
    users:    ['read', 'update'],
    posts:    ['create', 'read', 'update', 'delete'],
    settings: ['read'],
    billing:  ['read'],
    teams:    ['read', 'update'],
    reports:  ['read'],
  },
  MEMBER: {
    users:    ['read'],
    posts:    ['create', 'read', 'update'],
    settings: ['read'],
    teams:    ['read'],
  },
  VIEWER: {
    users:   ['read'],
    posts:   ['read'],
    teams:   ['read'],
    reports: ['read'],
  },
}

/**
 * Authenticates the current request via Supabase Auth JWT.
 * Throws AppError(401) if not authenticated.
 */
export async function authenticate() {
  const cookieStore = cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cs) => cs.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
      },
    }
  )

  const { data: { session }, error } = await supabase.auth.getSession()

  if (error || !session) {
    logger.warn('Authentication failed', { error: error?.message })
    throw Errors.unauthorized()
  }

  return session.user
}

/**
 * Checks that the given user has permission for (resource, action).
 * Throws AppError(403) if not authorized.
 */
export async function authorize(
  userId: string,
  resource: Resource,
  action: Action
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { role: true },
  })

  if (!user) {
    logger.warn('Authorization check: user not found', { userId })
    throw Errors.forbidden()
  }

  const allowed = PERMISSIONS[user.role as Role]?.[resource]?.includes(action)

  if (!allowed) {
    logger.warn('Authorization denied', { userId, resource, action, role: user.role })
    throw Errors.forbidden()
  }
}

/**
 * Combined authenticate + authorize in one call.
 */
export async function requirePermission(resource: Resource, action: Action) {
  const authUser = await authenticate()
  await authorize(authUser.id, resource, action)
  return authUser
}
