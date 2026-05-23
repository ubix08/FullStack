import { cn, formatDate, getInitials } from '@/lib/utils'
import type { User } from '@/types'

interface UserCardProps {
  user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'avatarUrl' | 'createdAt'>
  className?: string
  onSelect?: (userId: string) => void
  showMeta?: boolean
}

const ROLE_BADGE: Record<User['role'], { label: string; className: string }> = {
  ADMIN:   { label: 'Admin',   className: 'bg-red-100 text-red-700' },
  MANAGER: { label: 'Manager', className: 'bg-blue-100 text-blue-700' },
  MEMBER:  { label: 'Member',  className: 'bg-green-100 text-green-700' },
  VIEWER:  { label: 'Viewer',  className: 'bg-gray-100 text-gray-600' },
}

/**
 * UserCard — displays a user's avatar, name, email, and role badge.
 * Used in: user lists, team views, admin panels.
 */
export function UserCard({ user, className, onSelect, showMeta = false }: UserCardProps) {
  const badge = ROLE_BADGE[user.role]

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border bg-card p-4 shadow-sm',
        'transition-colors duration-150 hover:bg-accent/50',
        onSelect && 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        className
      )}
      onClick={() => onSelect?.(user.id)}
      onKeyDown={(e) => e.key === 'Enter' && onSelect?.(user.id)}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      aria-label={onSelect ? `Select ${user.name}` : undefined}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.avatarUrl}
            alt={`${user.name}'s avatar`}
            className="h-10 w-10 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            aria-hidden="true"
          >
            {getInitials(user.name)}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-card-foreground">{user.name}</p>
        <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        {showMeta && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Joined {formatDate(user.createdAt)}
          </p>
        )}
      </div>

      {/* Role badge */}
      <span
        className={cn(
          'flex-shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium',
          badge.className
        )}
      >
        {badge.label}
      </span>
    </div>
  )
}

export default UserCard
