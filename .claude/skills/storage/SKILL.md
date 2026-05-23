# Storage Skill — Supabase Storage
> Auto-invoked for file upload, download, or storage tasks.

## Architecture

```
Client ──(signed URL)──► Supabase Storage ──► CDN
           │
    Next.js API Route validates, generates URL
```

## Supabase Storage Client

```typescript
// src/lib/storage/supabase.ts
import { createClient } from '@supabase/supabase-js'

// Use service role for server-side operations
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export const storage = supabaseAdmin.storage

// Bucket names (create in Supabase dashboard)
export const BUCKETS = {
  AVATARS: 'avatars',          // Public bucket
  DOCUMENTS: 'documents',      // Private bucket
  EXPORTS: 'exports',          // Private bucket, auto-expire
} as const

/**
 * Generate a signed URL for private file access (15 min expiry)
 */
export async function getSignedUrl(bucket: string, path: string, expiresIn = 900) {
  const { data, error } = await storage.from(bucket).createSignedUrl(path, expiresIn)
  if (error) throw new Error(`Failed to generate signed URL: ${error.message}`)
  return data.signedUrl
}

/**
 * Upload file with validation
 */
export async function uploadFile(
  bucket: string,
  path: string,
  file: Buffer,
  contentType: string
) {
  const { data, error } = await storage.from(bucket).upload(path, file, {
    contentType,
    upsert: false, // Prevent accidental overwrites
  })
  if (error) throw new Error(`Upload failed: ${error.message}`)
  return data.path
}

/**
 * Delete file
 */
export async function deleteFile(bucket: string, path: string) {
  const { error } = await storage.from(bucket).remove([path])
  if (error) throw new Error(`Delete failed: ${error.message}`)
}
```

## Upload Route (with validation)

```typescript
// src/app/api/upload/avatar/route.ts
import { authenticate } from '@/lib/auth/middleware'
import { uploadFile, BUCKETS } from '@/lib/storage/supabase'
import { db } from '@/lib/db'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export async function POST(req: Request) {
  const user = await authenticate(req)
  const formData = await req.formData()
  const file = formData.get('file') as File

  if (!file) return Response.json({ error: 'No file provided' }, { status: 400 })
  if (file.size > MAX_FILE_SIZE) return Response.json({ error: 'File too large (max 5MB)' }, { status: 400 })
  if (!ALLOWED_TYPES.includes(file.type)) return Response.json({ error: 'Invalid file type' }, { status: 400 })

  const buffer = Buffer.from(await file.arrayBuffer())
  const ext = file.name.split('.').pop()
  const path = `${user.id}/avatar.${ext}` // Scoped to user

  await uploadFile(BUCKETS.AVATARS, path, buffer, file.type)

  const publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKETS.AVATARS}/${path}`
  await db.user.update({ where: { id: user.id }, data: { avatarUrl: publicUrl } })

  return Response.json({ url: publicUrl })
}
```

## Security Rules (set in Supabase dashboard)

```sql
-- Avatars bucket (public): anyone can read, owner can write
-- documents bucket (private): owner only
-- exports bucket (private): owner only, 24h expiry

-- Example RLS policy for documents bucket
CREATE POLICY "Users can upload own documents"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can read own documents"
ON storage.objects FOR SELECT
USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
```

## File Naming Convention

```
avatars/
  {userId}/avatar.{ext}            ← always overwrite previous

documents/
  {userId}/{uuid}.{ext}            ← unique per upload

exports/
  {userId}/{date}/{filename}.csv   ← date-organized, auto-expire 24h
```
