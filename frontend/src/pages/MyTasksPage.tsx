import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'

import { searchIssues } from '../api/issues'
import type { Issue } from '../api/issues'
import type { User } from '../types/auth'

type MyTasksPageProps = {
  currentUser: User | null
}

function MyTasksPage({ currentUser }: MyTasksPageProps) {
  const [issues, setIssues] = useState<Issue[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadTasks() {
      if (!currentUser) {
        setError('Missing user context')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)
        const data = await searchIssues({ assignee_id: currentUser.id })
        setIssues(data)
      } catch (err) {
        setError('Failed to load tasks assigned to you')
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    loadTasks()
  }, [currentUser])

  const groupedByStatus = useMemo(() => {
    return {
      'To Do': issues.filter((issue) => issue.status === 'To Do'),
      'In Progress': issues.filter((issue) => issue.status === 'In Progress'),
      Review: issues.filter((issue) => issue.status === 'Review'),
      Done: issues.filter((issue) => issue.status === 'Done'),
      Backlog: issues.filter((issue) => issue.status === 'Backlog'),
    }
  }, [issues])

  if (isLoading) {
    return <main className="flex-1 p-6 text-slate-500">Loading tasks...</main>
  }

  if (error) {
    return <main className="flex-1 p-6"><p className="text-red-600">{error}</p></main>
  }

  return (
    <main className="flex-1 p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-900">My tasks</h2>
        <p className="mt-1 text-sm text-slate-500">Assigned to {currentUser?.full_name ?? 'you'}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {Object.entries(groupedByStatus).map(([status, items]) => (
          <section key={status} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-slate-700">{status}</h3>
              <span className="rounded-full bg-white px-2 py-1 text-xs text-slate-500">{items.length}</span>
            </div>

            <div className="space-y-3">
              {items.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-4">No tasks</p>
              ) : (
                items.map((issue) => (
                  <Link
                    key={issue.id}
                    to={`/issues/${issue.id}`}
                    className="block rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-blue-300"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-blue-600">{issue.summary}</span>
                    </div>
                    <div className="text-xs text-slate-500">{issue.issue_type}</div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="rounded bg-slate-100 px-2 py-1 text-slate-600">{issue.priority ?? 'No priority'}</span>
                      {issue.story_points != null && (
                        <span className="rounded bg-blue-50 px-2 py-1 text-blue-700">{issue.story_points} SP</span>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

export default MyTasksPage
