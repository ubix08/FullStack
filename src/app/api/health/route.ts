import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET() {
  const start = Date.now()
  try {
    await db.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: 'ok',
      db: 'connected',
      latencyMs: Date.now() - start,
      ts: new Date().toISOString(),
      version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? 'local',
    })
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        db: 'disconnected',
        latencyMs: Date.now() - start,
        ts: new Date().toISOString(),
      },
      { status: 503 }
    )
  }
}
