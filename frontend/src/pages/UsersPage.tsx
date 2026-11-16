import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import axios from 'axios'

import { createUser, deleteUser, getUsers, updateUser } from '../api/users'
import type { UserCreate } from '../api/users'
import type { User } from '../types/auth'

type UsersPageProps = {
  currentUser: User
}

function UsersPage({ currentUser }: UsersPageProps) {
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newUser, setNewUser] = useState<UserCreate>({
    username: '',
    email: '',
    full_name: '',
    password: '',
  })
  const [editingUserId, setEditingUserId] = useState<number | null>(null)
  const [draft, setDraft] = useState({
    username: '',
    email: '',
    full_name: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null)
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null)

  useEffect(() => {
    async function loadUsers() {
      try {
        setIsLoading(true)
        const data = await getUsers()
        setUsers(data)
      } catch (err) {
        console.error('Error loading users:', err)
        setError('Failed to load users.')
      } finally {
        setIsLoading(false)
      }
    }

    void loadUsers()
  }, [])

  const filteredUsers = useMemo(() => {
    const normalized = search.trim().toLowerCase()

    if (!normalized) {
      return users
    }

    return users.filter((user) => {
      const haystack = [
        user.username,
        user.email,
        user.full_name,
      ]
        .join(' ')
        .toLowerCase()

      return haystack.includes(normalized)
    })
  }, [search, users])

  function startEditing(user: User) {
    setEditingUserId(user.id)
    setDraft({
      username: user.username,
      email: user.email,
      full_name: user.full_name,
    })
    setError(null)
  }

  function cancelEditing() {
    setEditingUserId(null)
    setDraft({ username: '', email: '', full_name: '' })
  }

  async function saveUser() {
    if (editingUserId === null) {
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      const updatedUser = await updateUser(editingUserId, draft)
      setUsers((currentUsers) =>
        currentUsers.map((user) =>
          user.id === updatedUser.id ? updatedUser : user,
        ),
      )
      cancelEditing()
    } catch (err) {
      console.error('Error updating user:', err)
      setError(
        axios.isAxiosError<{ detail?: string }>(err)
          ? err.response?.data.detail ?? 'Failed to update user.'
          : 'Failed to update user.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsCreating(true)
    setError(null)

    try {
      const createdUser = await createUser(newUser)
      setUsers((currentUsers) => [...currentUsers, createdUser])
      setNewUser({ username: '', email: '', full_name: '', password: '' })
      setIsCreateFormOpen(false)
    } catch (err) {
      console.error('Error creating user:', err)
      setError(
        axios.isAxiosError<{ detail?: string }>(err)
          ? err.response?.data.detail ?? 'Failed to create user.'
          : 'Failed to create user.',
      )
    } finally {
      setIsCreating(false)
    }
  }

  async function toggleUserActive(user: User) {
    setUpdatingUserId(user.id)
    setError(null)

    try {
      const updatedUser = await updateUser(user.id, {
        is_active: !user.is_active,
      })
      setUsers((currentUsers) =>
        currentUsers.map((item) => item.id === updatedUser.id ? updatedUser : item),
      )
    } catch (err) {
      console.error('Error changing user status:', err)
      setError(
        axios.isAxiosError<{ detail?: string }>(err)
          ? err.response?.data.detail ?? 'Failed to change user status.'
          : 'Failed to change user status.',
      )
    } finally {
      setUpdatingUserId(null)
    }
  }

  async function handleDeleteUser(user: User) {
    if (user.is_active) {
      setError('Only inactive users can be deleted.')
      return
    }
    if (!window.confirm(`Delete user "${user.full_name || user.username}"?`)) {
      return
    }

    setDeletingUserId(user.id)
    setError(null)
    try {
      await deleteUser(user.id)
      setUsers((currentUsers) => currentUsers.filter((item) => item.id !== user.id))
    } catch (err) {
      console.error('Error deleting user:', err)
      setError(
        axios.isAxiosError<{ detail?: string }>(err)
          ? err.response?.data.detail ?? 'Failed to delete user.'
          : 'Failed to delete user.',
      )
    } finally {
      setDeletingUserId(null)
    }
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Users</h2>
          <p className="mt-2 text-slate-500">
            Manage workspace users and update their profile information.
          </p>
        </div>

        <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Search users
          </label>
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or username"
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          </div>
          <button
            type="button"
            onClick={() => setIsCreateFormOpen((isOpen) => !isOpen)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {isCreateFormOpen ? 'Cancel' : 'Create user'}
          </button>
        </div>
      </div>

      {isCreateFormOpen && (
        <form
          onSubmit={handleCreateUser}
          className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2"
        >
          <input
            required
            minLength={3}
            maxLength={80}
            value={newUser.username}
            onChange={(event) => setNewUser({ ...newUser, username: event.target.value })}
            placeholder="Username"
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            required
            type="email"
            maxLength={255}
            value={newUser.email}
            onChange={(event) => setNewUser({ ...newUser, email: event.target.value })}
            placeholder="Email"
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            required
            maxLength={120}
            value={newUser.full_name}
            onChange={(event) => setNewUser({ ...newUser, full_name: event.target.value })}
            placeholder="Full name"
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <input
            required
            type="password"
            minLength={6}
            maxLength={128}
            value={newUser.password}
            onChange={(event) => setNewUser({ ...newUser, password: event.target.value })}
            placeholder="Temporary password"
            className="rounded-lg border border-slate-300 px-3 py-2"
          />
          <div className="flex justify-end md:col-span-2">
            <button
              type="submit"
              disabled={isCreating}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isCreating ? 'Creating...' : 'Create user'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="text-slate-500">Loading users...</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">User</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                      No users match your search.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const isEditing = editingUserId === user.id

                    return (
                      <tr key={user.id} className="border-t border-slate-200 align-top">
                        <td className="px-4 py-4">
                          {isEditing ? (
                            <div className="space-y-2">
                              <input
                                value={draft.full_name}
                                onChange={(event) =>
                                  setDraft({ ...draft, full_name: event.target.value })
                                }
                                className="w-full rounded border border-slate-300 px-2 py-1.5"
                                placeholder="Full name"
                              />
                              <input
                                value={draft.username}
                                onChange={(event) =>
                                  setDraft({ ...draft, username: event.target.value })
                                }
                                className="w-full rounded border border-slate-300 px-2 py-1.5"
                                placeholder="Username"
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="font-semibold text-slate-800">
                                {user.full_name || user.username}
                              </div>
                              <div className="text-xs text-slate-500">@{user.username}</div>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {isEditing ? (
                            <input
                              value={draft.email}
                              onChange={(event) =>
                                setDraft({ ...draft, email: event.target.value })
                              }
                              className="w-full rounded border border-slate-300 px-2 py-1.5"
                              placeholder="Email"
                            />
                          ) : (
                            user.email
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-medium ${
                              user.is_active
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {user.is_active ? 'Active' : 'Inactive'}
                          </span>
                          <button
                            type="button"
                            onClick={() => void toggleUserActive(user)}
                            disabled={
                              updatingUserId === user.id ||
                              (user.id === currentUser.id && user.is_active)
                            }
                            className="ml-2 rounded border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {updatingUserId === user.id
                              ? 'Saving...'
                              : user.is_active
                                ? 'Deactivate'
                                : 'Activate'}
                          </button>
                        </td>

                        <td className="px-4 py-4">
                          {isEditing ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={saveUser}
                                disabled={isSaving}
                                className="rounded bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700 disabled:opacity-50"
                              >
                                {isSaving ? 'Saving...' : 'Save'}
                              </button>

                              <button
                                type="button"
                                onClick={cancelEditing}
                                className="rounded border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteUser(user)}
                                disabled={user.is_active || deletingUserId === user.id}
                                className="rounded border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {deletingUserId === user.id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => startEditing(user)}
                                className="rounded border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteUser(user)}
                                disabled={user.is_active || deletingUserId === user.id}
                                className="rounded border border-red-200 px-3 py-1.5 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {deletingUserId === user.id ? 'Deleting...' : 'Delete'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  )
}

export default UsersPage
