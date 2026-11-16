import { useMemo, useState } from 'react'

import type { User } from '../types/auth'

type UserPickerValue = number | 'all'

type UserPickerProps = {
  users: User[]
  value: UserPickerValue | null
  onChange: (value: UserPickerValue | null) => void
  allowAll?: boolean
  allowUnassigned?: boolean
  recentUserIds?: number[]
  onUserSelected?: (userId: number) => void
  disabled?: boolean
}

function UserPicker({
  users,
  value,
  onChange,
  allowAll = false,
  allowUnassigned = false,
  recentUserIds = [],
  onUserSelected,
  disabled = false,
}: UserPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  const selectedLabel = value === 'all'
    ? 'All users'
    : value === null
      ? 'Unassigned'
      : (() => {
          const user = users.find((item) => item.id === value)
          return user ? user.full_name || user.username : `User #${value}`
        })()

  const suggestedUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase()

    if (normalized) {
      return users.filter((user) =>
        `${user.full_name} ${user.username} ${user.email}`
          .toLowerCase()
          .includes(normalized),
      ).slice(0, 10)
    }

    const recentUsers = recentUserIds
      .map((id) => users.find((user) => user.id === id))
      .filter((user): user is User => user !== undefined)

    return (recentUsers.length > 0 ? recentUsers : users).slice(0, 5)
  }, [query, recentUserIds, users])

  function choose(valueToSet: UserPickerValue | null) {
    onChange(valueToSet)

    if (typeof valueToSet === 'number') {
      onUserSelected?.(valueToSet)
    }

    setQuery('')
    setIsOpen(false)
  }

  return (
    <div className="relative min-w-48">
      <input
        type="text"
        value={isOpen ? query : selectedLabel}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => {
          setQuery('')
          setIsOpen(true)
        }}
        onClick={() => {
          if (!isOpen) {
            setQuery('')
            setIsOpen(true)
          }
        }}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) {
            setIsOpen(false)
            setQuery('')
          }
        }}
        disabled={disabled}
        aria-label="Search users"
        placeholder="Search users"
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
      />

      {isOpen && (
        <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {allowAll && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose('all')}
              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-100"
            >
              All users
            </button>
          )}

          {allowUnassigned && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(null)}
              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-100"
            >
              Unassigned
            </button>
          )}

          {suggestedUsers.map((user) => (
            <button
              key={user.id}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(user.id)}
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-slate-100"
            >
              <span>{user.full_name || user.username}</span>
              <span className="text-xs text-slate-500">@{user.username}</span>
            </button>
          ))}

          {suggestedUsers.length === 0 && (
            <p className="px-3 py-2 text-sm text-slate-500">No users found.</p>
          )}
        </div>
      )}
    </div>
  )
}

export default UserPicker
