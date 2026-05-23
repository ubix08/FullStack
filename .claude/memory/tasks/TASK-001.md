# TASK-001: Implement user avatar upload

**Status:** open
**Created:** 2024-01-15T10:00:00Z
**Assigned To:** backend-dev
**Priority:** medium
**Complexity:** M

## Description

Allow users to upload a profile avatar image. Images should be stored in Supabase Storage, the URL saved in the User record, and displayed in the navigation and profile page.

## Inputs

- Supabase Storage bucket `avatars` already created (public bucket)
- User model has `avatarUrl String?` column (see TASK-000 — completed)

## Acceptance Criteria

- [ ] `POST /api/upload/avatar` accepts multipart/form-data with `file` field
- [ ] Validates file type (JPEG, PNG, WebP, GIF only)
- [ ] Validates file size (max 5MB)
- [ ] Stores file at `{userId}/avatar.{ext}` in `avatars` bucket
- [ ] Updates `user.avatarUrl` in database
- [ ] Returns `{ url: string }` on success
- [ ] Returns 400 with descriptive error for invalid files
- [ ] Returns 401 for unauthenticated requests
- [ ] Tests written and passing (unit + integration)
- [ ] No TypeScript errors
- [ ] Reviewer approved

## Dependencies

- Requires: TASK-000 (add avatarUrl to User schema — completed)
- Blocks: TASK-002 (AvatarUpload UI component)

## Notes

- Use `.claude/skills/storage/SKILL.md` for implementation patterns
- Path structure: `{userId}/avatar.{ext}` — always overwrite, don't keep history
- Magic byte validation is nice-to-have, MIME type check is required minimum
