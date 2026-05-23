// src/test/helpers.tsx
import { render as rtlRender, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement, ReactNode } from 'react'
import type { User } from '@/types'

// ─── Render with providers ────────────────────────────────────────────────────

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries:   { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  })
}

function AllProviders({ children }: { children: ReactNode }) {
  const client = createTestQueryClient()
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

export function render(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return {
    user: userEvent.setup(),
    ...rtlRender(ui, { wrapper: AllProviders, ...options }),
  }
}

// ─── Mock data factories ──────────────────────────────────────────────────────

let idCounter = 0
const nextId = () => `test-id-${++idCounter}`
const now = new Date().toISOString()

export function createMockUser(overrides: Partial<User> = {}): User {
  return {
    id:        nextId(),
    email:     `user-${idCounter}@example.com`,
    name:      `Test User ${idCounter}`,
    avatarUrl: null,
    role:      'MEMBER',
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

export function createMockAdmin(overrides: Partial<User> = {}): User {
  return createMockUser({ role: 'ADMIN', name: 'Test Admin', ...overrides })
}

// ─── API fetch mock helpers ───────────────────────────────────────────────────

export function mockApiSuccess<T>(data: T, meta?: Record<string, unknown>) {
  return { ok: true, status: 200, json: async () => ({ data, meta }) } as Response
}

export function mockApiError(message: string, status = 400, code = 'BAD_REQUEST') {
  return { ok: false, status, json: async () => ({ error: message, code }) } as Response
}

// ─── Re-export testing library utilities ──────────────────────────────────────
export * from '@testing-library/react'
export { userEvent }
