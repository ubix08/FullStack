import { type NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { authenticate, authorize } from '@/lib/auth/middleware'
import { db } from '@/lib/db'
import { isAppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { rateLimit } from '@/lib/rate-limit'
import type { ApiListResponse, User } from '@/types'

// ─── Schemas ──────────────────────────────────────────────────────────────────

const QuerySchema = z.object({
  page:    z.coerce.number().int().positive().default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  search:  z.string().optional(),
  role:    z.enum(['ADMIN', 'MANAGER', 'MEMBER', 'VIEWER']).optional(),
})

const CreateUserSchema = z.object({
  name:  z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  role:  z.enum(['ADMIN', 'MANAGER', 'MEMBER', 'VIEWER']).default('MEMBER'),
})

// ─── Select shape (never return raw Prisma objects) ───────────────────────────

const USER_SELECT = {
  id: true, name: true, email: true,
  avatarUrl: true, role: true,
  createdAt: true, updatedAt: true,
} as const

// ─── GET /api/users ───────────────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  try {
    const authUser = await authenticate()
    await authorize(authUser.id, 'users', 'read')
    await rateLimit(req, { limit: 60, window: '1m' })

    const parsed = QuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams)
    )
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', code: 'BAD_REQUEST', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { page, perPage, search, role } = parsed.data
    const skip = (page - 1) * perPage

    const where = {
      ...(search && {
        OR: [
          { name:  { contains: search, mode: 'insensitive' as const } },
          { email: { contains: search, mode: 'insensitive' as const } },
        ],
      }),
      ...(role && { role }),
    }

    const [users, total] = await Promise.all([
      db.user.findMany({ where, skip, take: perPage, orderBy: { createdAt: 'desc' }, select: USER_SELECT }),
      db.user.count({ where }),
    ])

    logger.info('GET /api/users', { actorId: authUser.id, count: users.length, page })

    const response: ApiListResponse<User> = {
      data: users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString(), updatedAt: u.updatedAt.toISOString() })),
      meta: { page, perPage, total, hasMore: skip + perPage < total },
    }

    return NextResponse.json(response)
  } catch (error) {
    return handleError(error)
  }
}

// ─── POST /api/users ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticate()
    await authorize(authUser.id, 'users', 'create')

    const body = CreateUserSchema.safeParse(await req.json())
    if (!body.success) {
      return NextResponse.json(
        { error: 'Validation failed', code: 'BAD_REQUEST', details: body.error.flatten() },
        { status: 400 }
      )
    }

    const existing = await db.user.findUnique({ where: { email: body.data.email } })
    if (existing) {
      return NextResponse.json(
        { error: 'A user with this email already exists', code: 'CONFLICT' },
        { status: 409 }
      )
    }

    const user = await db.user.create({
      data: body.data,
      select: USER_SELECT,
    })

    logger.info('POST /api/users — user created', { actorId: authUser.id, newUserId: user.id })

    return NextResponse.json(
      { data: { ...user, createdAt: user.createdAt.toISOString(), updatedAt: user.updatedAt.toISOString() } },
      { status: 201 }
    )
  } catch (error) {
    return handleError(error)
  }
}

// ─── Error handler ────────────────────────────────────────────────────────────

function handleError(error: unknown): NextResponse {
  if (isAppError(error)) {
    return NextResponse.json(error.toJSON(), { status: error.statusCode })
  }
  logger.error('Unhandled error in /api/users', { error })
  return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
}
