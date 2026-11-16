
import { useEffect, useState } from 'react'
import type { DragEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { getProjects } from '../api/projects'
import type { Project } from '../api/projects'

import { getIssues, updateIssue } from '../api/issues'
import type { Issue } from '../api/issues'
import { getUsers } from '../api/users'
import UserPicker from '../components/UserPicker'
import type { User } from '../types/auth'

type ProjectBoardPageProps = {
  currentUser: User | null
}

const boardStatuses = [
  'Backlog',
  'To Do',
  'In Progress',
  'Review',
  'Done',
] as const

function ProjectBoardPage({ currentUser }: ProjectBoardPageProps) {
  const { projectId } = useParams()
  const navigate = useNavigate()

  const [project, setProject] = useState<Project | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [selectedUserId, setSelectedUserId] = useState<number | 'all' | null>('all')
  const [showOnlyMyTasks, setShowOnlyMyTasks] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [draggedIssueId, setDraggedIssueId] = useState<number | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Загрузка проекта и задач
  useEffect(() => {
    async function loadData() {
      if (!projectId) {
        setError('Project ID is missing')
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        const [projectsData, issuesData, usersData] = await Promise.all([
          getProjects(),
          getIssues(Number(projectId)),
          getUsers(),
        ])

        const currentProject = projectsData.find(
          (item) => item.id === Number(projectId),
        )

        if (!currentProject) {
          setError('Project not found')
          return
        }

        setProject(currentProject)
        setIssues(issuesData)
        setUsers(usersData)
      } catch {
        setError('Failed to load project board')
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [projectId])

  // Начало перетаскивания
  function handleDragStart(
    event: DragEvent<HTMLAnchorElement>,
    issueId: number,
  ) {
    setDraggedIssueId(issueId)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(issueId))
  }

  // Завершение перетаскивания
  function handleDragEnd() {
    setDraggedIssueId(null)
  }

  // Разрешаем сброс карточки на колонку
  function handleDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }

  // Обработка перемещения задачи
  async function handleDrop(
    event: DragEvent<HTMLElement>,
    newStatus: Issue['status'],
  ) {
    event.preventDefault()

    const issueId = Number(event.dataTransfer.getData('text/plain'))

    if (!issueId) {
      setDraggedIssueId(null)
      return
    }

    const draggedIssue = issues.find((issue) => issue.id === issueId)

    if (!draggedIssue || draggedIssue.status === newStatus) {
      setDraggedIssueId(null)
      return
    }

    setActionError(null)

    try {
      await updateIssue(issueId, {
        status: newStatus,
      })

      setIssues((currentIssues) =>
        currentIssues.map((issue) =>
          issue.id === issueId
            ? { ...issue, status: newStatus }
            : issue,
        ),
      )
    } catch (err) {
      setActionError('Не удалось изменить статус задачи.')
      console.error('Error updating issue status:', err)
    } finally {
      setDraggedIssueId(null)
    }
  }

  const effectiveAssigneeId = showOnlyMyTasks
    ? currentUser?.id ?? 'all'
    : selectedUserId

  const visibleIssues = effectiveAssigneeId === 'all'
    ? issues
    : issues.filter((issue) => issue.assignee_id === effectiveAssigneeId)

  const getUserDisplayName = (userId: number | null | undefined) => {
    if (userId === null || userId === undefined) {
      return 'Unassigned'
    }

    const matchedUser = users.find((user) => user.id === userId)
    if (!matchedUser) {
      return `User #${userId}`
    }

    return matchedUser.full_name || matchedUser.username
  }

  if (isLoading) {
    return <div className="p-6 text-slate-500">Loading board...</div>
  }

  if (error || !project) {
    return (
      <div className="p-6">
        <p className="text-red-600">{error ?? 'Project not found'}</p>
        <button
          onClick={() => navigate('/projects')}
          className="mt-4 text-blue-600 hover:underline"
        >
          Back to projects
        </button>
      </div>
    )
  }

  return (
    <main className="w-full p-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <Link
            to={`/projects/${project.id}`}
            className="text-sm text-slate-500 hover:text-blue-600"
          >
            ← Back to project
          </Link>

          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            {project.name} — Board
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            {project.key} · {visibleIssues.length} issues
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={showOnlyMyTasks}
              onChange={(event) => {
                const checked = event.target.checked
                setShowOnlyMyTasks(checked)
                setSelectedUserId(checked && currentUser ? currentUser.id : 'all')
              }}
            />
            Only my tasks
          </label>

          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-600">
            <span>Assignee</span>
            <UserPicker
              users={users}
              value={showOnlyMyTasks && currentUser ? currentUser.id : selectedUserId}
              allowAll
              allowUnassigned
              onChange={(value) => {
                setSelectedUserId(value)
                setShowOnlyMyTasks(false)
              }}
            />
          </div>

          <Link
            to={`/projects/${project.id}/issues/new`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Create issue
          </Link>
        </div>
      </div>

      {actionError && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      <div className="overflow-x-auto pb-4">
        <div className="grid min-w-[1100px] grid-cols-5 gap-4">
          {boardStatuses.map((status) => {
            const columnIssues = visibleIssues.filter(
              (issue) => issue.status === status,
            )

            return (
              <section
                key={status}
                onDragOver={handleDragOver}
                onDrop={(event) => handleDrop(event, status)}
                className="min-h-[500px] rounded-xl bg-slate-200/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-semibold text-slate-700">
                    {status}
                  </h2>

                  <span className="rounded-full bg-white px-2 py-1 text-xs text-slate-500">
                    {columnIssues.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {columnIssues.map((issue) => (
                    <Link
                      key={issue.id}
                      to={`/issues/${issue.id}`}
                      draggable
                      onDragStart={(event) =>
                        handleDragStart(event, issue.id)
                      }
                      onDragEnd={handleDragEnd}
                      className={`block cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-blue-300 hover:shadow active:cursor-grabbing ${
                        draggedIssueId === issue.id ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-blue-600">
                          {project.key}-{issue.number}
                        </span>

                        <span className="text-xs text-slate-400">
                          {issue.issue_type}
                        </span>
                      </div>

                      <p className="mb-3 text-sm font-medium text-slate-800">
                        {issue.summary}
                      </p>

                      <div className="mt-3 rounded bg-slate-50 px-2 py-1 text-xs text-slate-600">
                        Assignee: {getUserDisplayName(issue.assignee_id)}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded bg-slate-100 px-2 py-1 text-slate-600">
                          {issue.priority ?? 'No priority'}
                        </span>

                        {issue.story_points != null && (
                          <span className="rounded bg-blue-50 px-2 py-1 text-blue-700">
                            {issue.story_points} SP
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}

                  {columnIssues.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No issues
                    </p>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </main>
  )
}

export default ProjectBoardPage
