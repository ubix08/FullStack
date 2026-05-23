// src/types/index.ts
// Shared domain types used across the application.
// These are the canonical types — API routes should select into these shapes.

export type UserRole = 'ADMIN' | 'MANAGER' | 'MEMBER' | 'VIEWER'
export type SubscriptionPlan = 'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE'
export type SubscriptionStatus = 'ACTIVE' | 'INACTIVE' | 'PAST_DUE' | 'CANCELED' | 'TRIALING'

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string
  email: string
  name: string
  avatarUrl: string | null
  role: UserRole
  createdAt: string // ISO date string (JSON-serialized Date)
  updatedAt: string
}

export interface UserWithProfile extends User {
  profile: Profile | null
}

export interface UserWithSubscription extends User {
  subscription: Subscription | null
}

// ─── Profile ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string
  userId: string
  bio: string | null
  website: string | null
  location: string | null
  timezone: string
}

// ─── Subscription ─────────────────────────────────────────────────────────────

export interface Subscription {
  id: string
  userId: string
  plan: SubscriptionPlan
  status: SubscriptionStatus
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
  trialEndsAt: string | null
}

// ─── Post ─────────────────────────────────────────────────────────────────────

export interface Post {
  id: string
  title: string
  slug: string
  content: string | null
  excerpt: string | null
  published: boolean
  publishedAt: string | null
  authorId: string
  createdAt: string
  updatedAt: string
}

export interface PostWithAuthor extends Post {
  author: Pick<User, 'id' | 'name' | 'avatarUrl'>
  tags: Tag[]
}

// ─── Tag ──────────────────────────────────────────────────────────────────────

export interface Tag {
  id: string
  name: string
  slug: string
}

// ─── Team ─────────────────────────────────────────────────────────────────────

export interface Team {
  id: string
  name: string
  slug: string
  avatarUrl: string | null
  createdAt: string
}

export interface TeamMember {
  id: string
  teamId: string
  userId: string
  role: UserRole
  joinedAt: string | null
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>
}

// ─── API Response Envelope ────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta?: Record<string, unknown>
}

export interface ApiListResponse<T> {
  data: T[]
  meta: {
    page: number
    perPage: number
    total: number
    hasMore: boolean
  }
}

export interface ApiError {
  error: string
  code: string
  details?: unknown
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginationParams {
  page: number
  perPage: number
  cursor?: string
}
