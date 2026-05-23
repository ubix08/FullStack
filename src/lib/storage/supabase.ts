import { createClient } from '@supabase/supabase-js'
import { logger } from '@/lib/logger'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export const storage = supabaseAdmin.storage

export const BUCKETS = {
  AVATARS:   'avatars',   // Public
  DOCUMENTS: 'documents', // Private
  EXPORTS:   'exports',   // Private, short-lived
} as const

export type BucketName = typeof BUCKETS[keyof typeof BUCKETS]

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const MAX_AVATAR_SIZE = 5 * 1024 * 1024 // 5 MB

export interface UploadResult {
  path: string
  publicUrl?: string
}

/** Upload a file to a Supabase Storage bucket. */
export async function uploadFile(
  bucket: BucketName,
  path: string,
  file: Buffer,
  contentType: string,
  { upsert = false }: { upsert?: boolean } = {}
): Promise<UploadResult> {
  const { data, error } = await storage.from(bucket).upload(path, file, {
    contentType,
    upsert,
  })

  if (error) {
    logger.error('Storage upload failed', { bucket, path, error: error.message })
    throw new Error(`Upload failed: ${error.message}`)
  }

  const result: UploadResult = { path: data.path }

  if (bucket === BUCKETS.AVATARS) {
    result.publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${data.path}`
  }

  return result
}

/** Generate a signed URL for private file access. */
export async function getSignedUrl(
  bucket: BucketName,
  path: string,
  expiresIn = 900 // 15 minutes
): Promise<string> {
  const { data, error } = await storage.from(bucket).createSignedUrl(path, expiresIn)

  if (error || !data) {
    logger.error('Failed to create signed URL', { bucket, path, error })
    throw new Error(`Signed URL failed: ${error?.message ?? 'Unknown'}`)
  }

  return data.signedUrl
}

/** Delete a file from storage. */
export async function deleteFile(bucket: BucketName, path: string): Promise<void> {
  const { error } = await storage.from(bucket).remove([path])
  if (error) {
    logger.error('Storage delete failed', { bucket, path, error: error.message })
    throw new Error(`Delete failed: ${error.message}`)
  }
}

/** Validate avatar upload constraints. */
export function validateAvatarFile(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Invalid file type. Allowed: JPEG, PNG, WebP, GIF')
  }
  if (file.size > MAX_AVATAR_SIZE) {
    throw new Error('File too large. Maximum size is 5 MB')
  }
}
