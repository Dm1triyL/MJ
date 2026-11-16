import { useState } from 'react'

import { updateCurrentUser } from '../api/auth'
import type { User } from '../types/auth'

type ProfilePageProps = {
  currentUser: User
  onUserUpdated: (user: User) => void
}

function ProfilePage({ currentUser, onUserUpdated }: ProfilePageProps) {
  const [form, setForm] = useState({
    username: currentUser.username,
    email: currentUser.email,
    full_name: currentUser.full_name,
    password: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
    if (success) setSuccess(null)
    if (error) setError(null)
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setIsSaving(true)

    try {
      const payload: Record<string, string> = {}

      if (form.username.trim() && form.username !== currentUser.username) payload.username = form.username.trim()
      if (form.email.trim() && form.email !== currentUser.email) payload.email = form.email.trim()
      if (form.full_name.trim() && form.full_name !== currentUser.full_name) payload.full_name = form.full_name.trim()
      if (form.password.trim()) payload.password = form.password

      if (Object.keys(payload).length === 0) {
        setSuccess('No changes to save.')
        setIsSaving(false)
        return
      }

      const updatedUser = await updateCurrentUser(payload)
      onUserUpdated(updatedUser)
      setSuccess('Profile updated successfully.')
      setForm((current) => ({ ...current, password: '' }))
    } catch (err) {
      console.error(err)
      setError('Unable to update profile. Please check the values and try again.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Profile settings</h2>
        <p className="mt-2 text-slate-500">Update your personal details and account security.</p>
      </div>

      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Username</label>
            <input
              value={form.username}
              onChange={(event) => handleChange('username', event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => handleChange('email', event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full name</label>
            <input
              value={form.full_name}
              onChange={(event) => handleChange('full_name', event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">New password</label>
            <input
              type="password"
              value={form.password}
              onChange={(event) => handleChange('password', event.target.value)}
              placeholder="Leave empty to keep the current password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
          )}

          {success && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {isSaving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </main>
  )
}

export default ProfilePage
