import { NextRequest } from 'next/server'
import { Errors } from '@/lib/errors'

// In-memory store (use Redis in production for multi-instance deployments)
const requestCounts = new Map<string, { count: number; resetAt: number }>()

type TimeUnit = 's' | 'm' | 'h'

function parseWindow(window: string): number {
  const unit = window.slice(-1) as TimeUnit
  const value = parseInt(window.slice(0, -1), 10)
  const multipliers: Record<TimeUnit, number> = { s: 1000, m: 60_000, h: 3_600_000 }
  return value * (multipliers[unit] ?? 60_000)
}

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const ip = forwarded?.split(',')[0]?.trim() ?? 'unknown'
  return `${ip}:${req.nextUrl.pathname}`
}

interface RateLimitOptions {
  limit: number
  window: string // e.g. "1m", "15m", "1h"
  keyFn?: (req: NextRequest) => string
}

/**
 * Simple in-memory rate limiter.
 * Replace with Upstash Redis for production multi-instance deployments.
 */
export async function rateLimit(
  req: NextRequest,
  { limit, window, keyFn }: RateLimitOptions
): Promise<void> {
  const key = keyFn ? keyFn(req) : getClientKey(req)
  const windowMs = parseWindow(window)
  const now = Date.now()

  const record = requestCounts.get(key)

  if (!record || now > record.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + windowMs })
    return
  }

  record.count++

  if (record.count > limit) {
    throw Errors.tooManyRequests()
  }
}

// Cleanup old entries periodically (prevent memory leak)
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now()
    for (const [key, record] of requestCounts.entries()) {
      if (now > record.resetAt) requestCounts.delete(key)
    }
  }, 60_000)
}
