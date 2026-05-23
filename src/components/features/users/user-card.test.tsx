import { describe, it, expect, vi } from 'vitest'
import { render, screen, createMockUser } from '@/test/helpers'
import { UserCard } from './user-card'

describe('UserCard', () => {
  it('renders user name and email', () => {
    const user = createMockUser({ name: 'Alice Smith', email: 'alice@example.com' })
    render(<UserCard user={user} />)
    expect(screen.getByText('Alice Smith')).toBeInTheDocument()
    expect(screen.getByText('alice@example.com')).toBeInTheDocument()
  })

  it('displays role badge with correct label', () => {
    const admin = createMockUser({ role: 'ADMIN' })
    const { rerender } = render(<UserCard user={admin} />)
    expect(screen.getByText('Admin')).toBeInTheDocument()

    rerender(<UserCard user={{ ...admin, role: 'VIEWER' }} />)
    expect(screen.getByText('Viewer')).toBeInTheDocument()
  })

  it('shows avatar image when avatarUrl is provided', () => {
    const user = createMockUser({ avatarUrl: 'https://example.com/avatar.jpg', name: 'Bob' })
    render(<UserCard user={user} />)
    const img = screen.getByAltText("Bob's avatar")
    expect(img).toHaveAttribute('src', 'https://example.com/avatar.jpg')
  })

  it('shows initials fallback when no avatarUrl', () => {
    const user = createMockUser({ avatarUrl: null, name: 'Carol Davis' })
    render(<UserCard user={user} />)
    expect(screen.getByText('CD')).toBeInTheDocument()
  })

  it('calls onSelect with user id when clicked', async () => {
    const onSelect = vi.fn()
    const user = createMockUser()
    const { user: userEvent } = render(<UserCard user={user} onSelect={onSelect} />)

    await userEvent.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith(user.id)
    expect(onSelect).toHaveBeenCalledTimes(1)
  })

  it('triggers onSelect on Enter key press', async () => {
    const onSelect = vi.fn()
    const user = createMockUser()
    const { user: userEvent } = render(<UserCard user={user} onSelect={onSelect} />)

    screen.getByRole('button').focus()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith(user.id)
  })

  it('does not render as button when onSelect is not provided', () => {
    const user = createMockUser()
    render(<UserCard user={user} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('shows joined date when showMeta is true', () => {
    const user = createMockUser({ createdAt: '2024-01-15T00:00:00.000Z' })
    render(<UserCard user={user} showMeta />)
    expect(screen.getByText(/Joined/)).toBeInTheDocument()
  })
})
