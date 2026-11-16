import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import type { IssueCreate } from '../api/issues'
import { createIssue } from '../api/issues'
import { getUsers } from '../api/users'
import UserPicker from '../components/UserPicker'
import type { User } from '../types/auth'

const RECENT_ASSIGNEES_KEY = 'personal-jira-recent-assignees'

function readRecentAssigneeIds(): number[] {
  const saved = localStorage.getItem(RECENT_ASSIGNEES_KEY)
  if (!saved) {
    return []
  }

  try {
    const parsed: unknown = JSON.parse(saved)
    return Array.isArray(parsed)
      ? parsed.filter((id): id is number => Number.isInteger(id)).slice(0, 5)
      : []
  } catch (err) {
    console.error('Failed to parse recent assignees:', err)
    localStorage.removeItem(RECENT_ASSIGNEES_KEY)
    return []
  }
}

type CreateIssuePageProps = {
  currentUser: User | null
}

function CreateIssuePage({ currentUser }: CreateIssuePageProps) {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [recentAssigneeIds, setRecentAssigneeIds] = useState(readRecentAssigneeIds)
  const [formData, setFormData] = useState<{
    issue_type: IssueCreate['issue_type']
    summary: string
    description: string
    acceptance_criteria: string
    status: IssueCreate['status']
    priority: NonNullable<IssueCreate['priority']>
    story_points: string
    due_date: string
    assignee_id: number | null
  }>({
    issue_type: 'Task',
    summary: '',
    description: '',
    acceptance_criteria: '',
    status: 'To Do',
    priority: 'Medium',
    story_points: '',
    due_date: '',
    assignee_id: currentUser?.id ?? null,
  })

  useEffect(() => {
    async function loadUsers() {
      try {
        const data = await getUsers(true)
        setUsers(data)
      } catch (err) {
        console.error('Error loading users:', err)
      }
    }

    void loadUsers()
  }, [])

  useEffect(() => {
    if (!currentUser) {
      return
    }

    setFormData((previous) => ({
      ...previous,
      assignee_id: previous.assignee_id ?? currentUser.id,
    }))
  }, [currentUser])

  function rememberAssignee(userId: number) {
    const next = [
      userId,
      ...recentAssigneeIds.filter((id) => id !== userId),
    ].slice(0, 5)
    setRecentAssigneeIds(next)
    try {
      localStorage.setItem(RECENT_ASSIGNEES_KEY, JSON.stringify(next))
    } catch (err) {
      console.error('Failed to store recent assignees:', err)
    }
  }

  async function handleSave() {
    if (!projectId || !Number.isInteger(Number(projectId))) {
      setError('Invalid project ID.')
      return
    }

    if (!formData.summary.trim()) {
      setError('Summary is required.')
      return
    }

    setIsSaving(true)
    setError(null)

    const issueData: IssueCreate = {
      project_id: Number(projectId),
      issue_type: formData.issue_type,
      summary: formData.summary.trim(),
      description: formData.description || null,
      acceptance_criteria: formData.acceptance_criteria || null,
      status: formData.status,
      priority: formData.priority,
      story_points: formData.story_points ? Number(formData.story_points) : null,
      due_date: formData.due_date || null,
      reporter_id: currentUser?.id ?? null,
      assignee_id: formData.assignee_id ?? currentUser?.id ?? null,
    }

    try {
      await createIssue(issueData)
      if (issueData.assignee_id !== null && issueData.assignee_id !== undefined) {
        rememberAssignee(issueData.assignee_id)
      }
      navigate(`/projects/${projectId}/board`)
    } catch (err) {
      console.error('Error creating issue:', err)
      setError('Failed to create issue.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-6">
        <Link
          to={`/projects/${projectId}`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Back to project
        </Link>

        <h2 className="mt-3 text-2xl font-bold text-slate-800">
          Create issue
        </h2>
      </div>

      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
        <div className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Issue type
            </label>
            <select
              value={formData.issue_type}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  issue_type: event.target.value as IssueCreate['issue_type'],
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Epic">Epic</option>
              <option value="Story">Story</option>
              <option value="Task">Task</option>
              <option value="Bug">Bug</option>
              <option value="Sub-task">Sub-task</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Summary *
            </label>
            <input
              type="text"
              value={formData.summary}
              onChange={(event) =>
                setFormData({ ...formData, summary: event.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Enter issue summary"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(event) =>
                setFormData({ ...formData, description: event.target.value })
              }
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Describe the issue"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Acceptance criteria
            </label>
            <textarea
              value={formData.acceptance_criteria}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  acceptance_criteria: event.target.value,
                })
              }
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="Describe what should be considered complete"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  status: event.target.value as IssueCreate['status'],
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Backlog">Backlog</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="Review">Review</option>
              <option value="Done">Done</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select
              value={formData.priority}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  priority: event.target.value as NonNullable<IssueCreate['priority']>,
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="Lowest">Lowest</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Highest">Highest</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Assignee
            </label>
            <UserPicker
              users={users}
              value={formData.assignee_id}
              recentUserIds={recentAssigneeIds}
              onChange={(value) =>
                setFormData((previous) => ({
                  ...previous,
                  assignee_id: typeof value === 'number' ? value : null,
                }))
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Due date
            </label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(event) =>
                setFormData({ ...formData, due_date: event.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Story points
            </label>
            <input
              type="number"
              min="0"
              value={formData.story_points}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  story_points: event.target.value,
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
              placeholder="e.g. 3"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        )}

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={() => navigate(`/projects/${projectId}`)}
            disabled={isSaving}
            className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </main>
  )
}

export default CreateIssuePage