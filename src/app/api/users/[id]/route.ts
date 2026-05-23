import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticate, authorize } from '@/lib/auth/middleware'
import { db } from '@/lib/db'
import { isAppError, Errors } from '@/lib/errors'
import { logger } from '@/lib/logger'

const ParamsSchema = z.object({ id: z.string().min(1) })

const UpdateUserSchema = z.object({
  name:  z.string().min(2).max(100).optional(),
  role:  z.enum(['ADMIN', 'MANAGER', 'MEMBER', 'VIEWER']).optional(),
  avatarUrl: z.string().url().nullable().optional(),
}).strict()

const USER_SELECT = {
  id: true, name: true, email: true,
  avatarUrl: true, role: true,
  createdAt: true, updatedAt: true,
} as const

function serializeUser(u: { createdAt: Date; updatedAt: Date; [k: string]: unknown }) {
  return { ...u, createdAt: u.createdAt.toISOString(), updatedAt: u.updatedAt.toISOString() }
}

// ─── GET /api/users/:id ───────────────────────────────────────────────────────

export async function GET(
  req: NextRequest,
  { params }: { params: unknown }
) {
  try {
    const { id } = ParamsSchema.parse(params)
    const authUser = await authenticate()
    await authorize(authUser.id, 'users', 'read')

    const user = await db.user.findUnique({ where: { id }, select: USER_SELECT })
    if (!user) throw Errors.notFound('User')

    return NextResponse.json({ data: serializeUser(user) })
  } catch (error) {
    return handleError(error)
  }
}

// ─── PATCH /api/users/:id ─────────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: { params: unknown }
) {
  try {
    const { id } = ParamsSchema.parse(params)
    const authUser = await authenticate()

    // Users can update themselves; admins can update anyone
    const isSelf = authUser.id === id
    if (!isSelf) await authorize(authUser.id, 'users', 'update')

    const body = UpdateUserSchema.safeParse(await req.json())
    if (!body.success) {
      return NextResponse.json(
        { error: 'Validation failed', code: 'BAD_REQUEST', details: body.error.flatten() },
        { status: 400 }
      )
    }

    // Only admins can change roles
    if (body.data.role && isSelf) {
      return NextResponse.json(
        { error: 'You cannot change your own role', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing) throw Errors.notFound('User')

    const user = await db.user.update({
      where: { id },
      data: body.data,
      select: USER_SELECT,
    })

    logger.info('PATCH /api/users/:id', { actorId: authUser.id, targetId: id })
    return NextResponse.json({ data: serializeUser(user) })
  } catch (error) {
    return handleError(error)
  }
}

// ─── DELETE /api/users/:id ────────────────────────────────────────────────────

export async function DELETE(
  req: NextRequest,
  { params }: { params: unknown }
) {
  try {
    const { id } = ParamsSchema.parse(params)
    const authUser = await authenticate()
    await authorize(authUser.id, 'users', 'delete')

    if (authUser.id === id) {
      return NextResponse.json(
        { error: 'You cannot delete your own account via this endpoint', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    const existing = await db.user.findUnique({ where: { id } })
    if (!existing) throw Errors.notFound('User')

    await db.user.delete({ where: { id } })

    logger.info('DELETE /api/users/:id', { actorId: authUser.id, targetId: id })
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return handleError(error)
  }
}

function handleError(error: unknown): NextResponse {
  if (isAppError(error)) {
    return NextResponse.json(error.toJSON(), { status: error.statusCode })
  }
  logger.error('Unhandled error in /api/users/[id]', { error })
  return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
}
