import { type NextRequest, NextResponse } from 'next/server'
import { authenticate } from '@/lib/auth/middleware'
import { uploadFile, validateAvatarFile, BUCKETS } from '@/lib/storage/supabase'
import { db } from '@/lib/db'
import { isAppError } from '@/lib/errors'
import { logger } from '@/lib/logger'
import { rateLimit } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    const authUser = await authenticate()
    await rateLimit(req, { limit: 10, window: '1h' }) // Avatar uploads: max 10/hour

    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No file provided', code: 'BAD_REQUEST' }, { status: 400 })
    }

    // Validate before reading buffer (fast rejection)
    try {
      validateAvatarFile(file)
    } catch (err) {
      return NextResponse.json(
        { error: (err as Error).message, code: 'BAD_REQUEST' },
        { status: 400 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    const path = `${authUser.id}/avatar.${ext}`

    const result = await uploadFile(BUCKETS.AVATARS, path, buffer, file.type, { upsert: true })

    // Update user record
    await db.user.update({
      where: { id: authUser.id },
      data: { avatarUrl: result.publicUrl ?? null },
    })

    logger.info('Avatar uploaded', { userId: authUser.id, path })
    return NextResponse.json({ data: { url: result.publicUrl } })
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json(error.toJSON(), { status: error.statusCode })
    }
    logger.error('Avatar upload failed', { error })
    return NextResponse.json({ error: 'Upload failed', code: 'INTERNAL_ERROR' }, { status: 500 })
  }
}
