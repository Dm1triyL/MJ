
import { useEffect, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import {
  getIssue,
  updateIssue,
  deleteIssue,
  getIssueHistory,
  getIssues,
  createIssue,
} from '../api/issues'

import type {
  Issue,
  IssueUpdate,
  IssueHistory,
  IssueCreate,
} from '../api/issues'

import {
  getComments,
  createComment,
  updateComment,
  deleteComment,
} from '../api/comments'

import type { Comment } from '../api/comments'

import { getProjects } from '../api/projects'
import type { Project } from '../api/projects'
import { getUsers } from '../api/users'
import UserPicker from '../components/UserPicker'
import type { User } from '../types/auth'

type EditableField =
  | 'summary'
  | 'status'
  | 'priority'
  | 'story_points'
  | 'due_date'
  | 'description'
  | 'acceptance_criteria'

const statuses = ['Backlog', 'To Do', 'In Progress', 'Review', 'Done']
const priorities = ['Lowest', 'Low', 'Medium', 'High', 'Highest']

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

type IssuePageProps = {
  currentUser: { id: number } | null
}

export default function IssuePage({ currentUser }: IssuePageProps) {
  const { issueId } = useParams()
  const navigate = useNavigate()

  const [issue, setIssue] = useState<Issue | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [history, setHistory] = useState<IssueHistory[]>([])
  const [subtasks, setSubtasks] = useState<Issue[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  // Inline editing
  const [editingField, setEditingField] = useState<EditableField | null>(null)
  const [editValue, setEditValue] = useState('')
  const [isSavingField, setIsSavingField] = useState(false)
  const [isEditingAssignee, setIsEditingAssignee] = useState(false)
  const [assigneeDraft, setAssigneeDraft] = useState<number | null>(null)

  // Delete
  const [isDeleting, setIsDeleting] = useState(false)

  // Comments
  const [newComment, setNewComment] = useState('')
  const [isAddingComment, setIsAddingComment] = useState(false)
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [editingCommentBody, setEditingCommentBody] = useState('')

  // Subtasks
  const [isCreatingSubtask, setIsCreatingSubtask] = useState(false)
  const [subtaskSummary, setSubtaskSummary] = useState('')
  const [subtaskDescription, setSubtaskDescription] = useState('')
  const [subtaskPriority, setSubtaskPriority] =
    useState<NonNullable<IssueCreate['priority']>>('Medium')
  const [isSavingSubtask, setIsSavingSubtask] = useState(false)

  // Collapsible panels
  const [subtasksExpanded, setSubtasksExpanded] = useState(true)
  const [commentsExpanded, setCommentsExpanded] = useState(true)
  const [historyExpanded, setHistoryExpanded] = useState(false)

  async function loadData() {
    if (!issueId) return

    setLoading(true)
    setError(null)

    try {
      const id = Number(issueId)

      const [
        loadedIssue,
        loadedComments,
        loadedHistory,
        loadedProjects,
        loadedUsers,
      ] = await Promise.all([
        getIssue(id),
        getComments(id),
        getIssueHistory(id),
        getProjects(),
        getUsers(),
      ])

      const projectIssues = await getIssues(loadedIssue.project_id)

      setIssue(loadedIssue)
      setUsers(loadedUsers)
      setComments(loadedComments)
      setHistory(loadedHistory)

      setProject(
        loadedProjects.find(
          item => item.id === loadedIssue.project_id,
        ) ?? null,
      )

      setSubtasks(
        projectIssues.filter(
          item => item.parent_id === loadedIssue.id,
        ),
      )
    } catch (err) {
      console.error(err)
      setError('Не удалось загрузить задачу.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [issueId])

  // Сортировка комментариев: новые сверху
  const sortedComments = [...comments].sort(
    (a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime(),
  )

  function startEditing(field: EditableField) {
    if (!issue) return

    const value = issue[field]

    setEditValue(
      value === null || value === undefined
        ? ''
        : String(value),
    )

    setEditingField(field)
    setActionError(null)
  }

  function cancelEditing() {
    setEditingField(null)
    setEditValue('')
    setActionError(null)
  }

  async function saveField(field: EditableField) {
    if (!issue) return

    let value: string | number | null = editValue

    if (field === 'summary') {
      value = editValue.trim()

      if (!value) {
        setActionError('Summary не может быть пустым.')
        return
      }
    }

    if (field === 'story_points') {
      if (editValue.trim() === '') {
        value = null
      } else {
        const points = Number(editValue)

        if (!Number.isFinite(points) || points < 0) {
          setActionError('Story Points должны быть числом не меньше 0.')
          return
        }

        value = points
      }
    }

    if (field === 'due_date') {
      value = editValue || null
    }

    if (
      field === 'description' ||
      field === 'acceptance_criteria'
    ) {
      value = editValue || null
    }

    setIsSavingField(true)
    setActionError(null)

    try {
      const payload = {
        [field]: value,
      } as IssueUpdate

      const updatedIssue = await updateIssue(issue.id, payload)

      setIssue(updatedIssue)
      setEditingField(null)
      setEditValue('')

      const updatedHistory = await getIssueHistory(issue.id)
      setHistory(updatedHistory)
    } catch (err) {
      console.error(err)
      setActionError('Не удалось сохранить изменения.')
    } finally {
      setIsSavingField(false)
    }
  }

  async function saveAssignee() {
    if (!issue) return

    setIsSavingField(true)
    setActionError(null)
    try {
      const updatedIssue = await updateIssue(issue.id, {
        assignee_id: assigneeDraft,
      })
      setIssue(updatedIssue)
      setIsEditingAssignee(false)
      setHistory(await getIssueHistory(issue.id))
    } catch (err) {
      console.error(err)
      setActionError('Не удалось изменить ответственного.')
    } finally {
      setIsSavingField(false)
    }
  }

  function handleEditKeyDown(
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    field: EditableField,
  ) {
    if (event.key === 'Escape') {
      cancelEditing()
    }

    if (
      event.key === 'Enter' &&
      field !== 'description' &&
      field !== 'acceptance_criteria'
    ) {
      event.preventDefault()
      saveField(field)
    }
  }

  async function handleDeleteIssue() {
    if (!issue) return

    const confirmed = window.confirm(
      `Удалить задачу ${project?.key ?? issue.project_id}-${issue.number}?`,
    )

    if (!confirmed) return

    setIsDeleting(true)
    setActionError(null)

    try {
      await deleteIssue(issue.id)
      navigate(`/projects/${issue.project_id}/board`)
    } catch (err) {
      console.error(err)
      setActionError('Не удалось удалить задачу.')
      setIsDeleting(false)
    }
  }

  // Comments

  async function handleAddComment() {
    if (!issue || !newComment.trim()) return

    setIsAddingComment(true)
    setActionError(null)

    try {
      const createdComment = await createComment(issue.id, {
        body: newComment.trim(),
      })

      setComments(current => [...current, createdComment])
      setNewComment('')
    } catch (err) {
      console.error(err)
      setActionError('Не удалось добавить комментарий.')
    } finally {
      setIsAddingComment(false)
    }
  }

  async function handleSaveComment(commentId: number) {
    if (!editingCommentBody.trim()) return

    setActionError(null)

    try {
      const updatedComment = await updateComment(commentId, {
        body: editingCommentBody.trim(),
      })

      setComments(current =>
        current.map(comment =>
          comment.id === commentId ? updatedComment : comment,
        ),
      )

      setEditingCommentId(null)
      setEditingCommentBody('')
    } catch (err) {
      console.error(err)
      setActionError('Не удалось обновить комментарий.')
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!window.confirm('Удалить комментарий?')) return

    setActionError(null)

    try {
      await deleteComment(commentId)

      setComments(current =>
        current.filter(comment => comment.id !== commentId),
      )
    } catch (err) {
      console.error(err)
      setActionError('Не удалось удалить комментарий.')
    }
  }

  // Subtasks

  async function handleCreateSubtask() {
    if (!issue || !subtaskSummary.trim()) return

    setIsSavingSubtask(true)
    setActionError(null)

    const subtaskData: IssueCreate = {
      project_id: issue.project_id,
      parent_id: issue.id,
      issue_type: 'Sub-task',
      summary: subtaskSummary.trim(),
      description: subtaskDescription.trim() || null,
      status: 'To Do',
      priority: subtaskPriority,
      reporter_id: currentUser?.id ?? null,
      assignee_id: currentUser?.id ?? null,
    }

    try {
      const createdSubtask = await createIssue(subtaskData)

      setSubtasks(current => [...current, createdSubtask])

      setSubtaskSummary('')
      setSubtaskDescription('')
      setSubtaskPriority('Medium')
      setIsCreatingSubtask(false)
    } catch (err) {
      console.error(err)
      setActionError('Не удалось создать подзадачу.')
    } finally {
      setIsSavingSubtask(false)
    }
  }

  // Editable text field

  function renderTextField(
    field: EditableField,
    label: string,
    value: string | null | undefined,
    multiline = false,
  ) {
    const isEditing = editingField === field

    return (
      <div className="border-b border-gray-200 py-3">
        <div className="mb-2 text-sm font-medium text-gray-500">
          {label}
        </div>

        {isEditing ? (
          <div className="space-y-2">
            {multiline ? (
              <textarea
                autoFocus
                value={editValue}
                onChange={event => setEditValue(event.target.value)}
                onKeyDown={event => handleEditKeyDown(event, field)}
                rows={4}
                className="w-full rounded border border-gray-300 p-2"
              />
            ) : (
              <input
                autoFocus
                type={field === 'due_date' ? 'date' : 'text'}
                value={editValue}
                onChange={event => setEditValue(event.target.value)}
                onKeyDown={event => handleEditKeyDown(event, field)}
                className="w-full rounded border border-gray-300 p-2"
              />
            )}

            <div className="flex gap-2">
              <button
                onClick={() => saveField(field)}
                disabled={isSavingField}
                className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
              >
                Сохранить
              </button>

              <button
                onClick={cancelEditing}
                disabled={isSavingField}
                className="rounded border px-3 py-1"
              >
                Отмена
              </button>
            </div>
          </div>
        ) : (
          <div className="group flex items-start justify-between gap-2">
            <div
              onDoubleClick={() => startEditing(field)}
              title="Двойной клик для редактирования"
              className="min-h-6 flex-1 cursor-pointer whitespace-pre-wrap rounded p-1 hover:bg-gray-100"
            >
              {value || (
                <span className="text-gray-400">Не указано</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => startEditing(field)}
              title={`Редактировать: ${label}`}
              aria-label={`Редактировать: ${label}`}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
            >
              ✎
            </button>
          </div>
        )}
      </div>
    )
  }

  // Editable select field

  function renderSelectField(
    field: 'status' | 'priority',
    label: string,
    value: string,
    options: string[],
  ) {
    const isEditing = editingField === field

    return (
      <div className="border-b border-gray-200 py-3">
        <div className="mb-2 text-sm font-medium text-gray-500">
          {label}
        </div>

        {isEditing ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              autoFocus
              value={editValue}
              onChange={event => setEditValue(event.target.value)}
              className="rounded border border-gray-300 p-2"
            >
              {options.map(option => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <button
              onClick={() => saveField(field)}
              disabled={isSavingField}
              className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
            >
              Сохранить
            </button>

            <button
              onClick={cancelEditing}
              disabled={isSavingField}
              className="rounded border px-3 py-1"
            >
              Отмена
            </button>
          </div>
        ) : (
          <div className="group flex items-center justify-between gap-2">
            <div
              onDoubleClick={() => startEditing(field)}
              title="Двойной клик для редактирования"
              className="cursor-pointer rounded p-1 hover:bg-gray-100"
            >
              {value}
            </div>

            <button
              type="button"
              onClick={() => startEditing(field)}
              title={`Редактировать: ${label}`}
              aria-label={`Редактировать: ${label}`}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-blue-600"
            >
              ✎
            </button>
          </div>
        )}
      </div>
    )
  }

  // Collapsible panel header

  function renderPanelHeader(
    title: string,
    count: number,
    expanded: boolean,
    onToggle: () => void,
  ) {
    return (
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="font-semibold">
          {title} ({count})
        </span>

        <span className="text-lg text-gray-500">
          {expanded ? '⌄' : '›'}
        </span>
      </button>
    )
  }

  if (loading) {
    return <div className="p-6">Загрузка задачи...</div>
  }

  if (error || !issue) {
    return (
      <div className="p-6">
        <p className="text-red-600">
          {error || 'Задача не найдена.'}
        </p>

        <button
          onClick={() => navigate(-1)}
          className="mt-4 text-blue-600 hover:underline"
        >
          Назад
        </button>
      </div>
    )
  }

  const issueKey = `${project?.key ?? issue.project_id}-${issue.number}`
  const getUserName = (userId: number | null | undefined) => {
    if (userId === null || userId === undefined) {
      return 'Unassigned'
    }

    const match = users.find((user) => user.id === userId)
    return match ? match.full_name || match.username : `User #${userId}`
  }
  const getHistoryValue = (
    fieldName: string | null,
    value: string | null,
  ) => {
    if (fieldName !== 'assignee_id') {
      return value ?? '—'
    }

    if (value === null) {
      return 'Unassigned'
    }

    const userId = Number(value)
    return Number.isInteger(userId) ? getUserName(userId) : value
  }
  const getHistoryActorName = (actorId: number | null) =>
    actorId === null ? 'Unknown user' : getUserName(actorId)

  return (
    <div className="w-full p-6">
      {/* Page header */}

      <div className="mb-6">
        <Link
          to={`/projects/${issue.project_id}/board`}
          className="text-sm text-blue-600 hover:underline"
        >
          ← {project?.name ?? 'Проект'}
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-1 text-sm text-gray-500">
              {issueKey} · {issue.issue_type}
            </div>

            <h1 className="text-2xl font-semibold">
              {issue.summary}
            </h1>
          </div>

          <button
            onClick={handleDeleteIssue}
            disabled={isDeleting}
            className="rounded border border-red-300 px-4 py-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {isDeleting ? 'Удаление...' : 'Delete'}
          </button>
        </div>
      </div>

      {actionError && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {/* Main two-column layout */}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        {/* Central column: Details */}

        <main className="min-w-0">
          <section className="w-full rounded-lg border border-gray-200 p-5">
            <h2 className="mb-4 text-lg font-semibold">
              Details
            </h2>

            <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
              <div>
                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Issue Type
                  </div>
                  <div>{issue.issue_type}</div>
                </div>

                {renderSelectField(
                  'status',
                  'Status',
                  issue.status,
                  statuses,
                )}

                {renderSelectField(
                  'priority',
                  'Priority',
                  issue.priority ?? 'Medium',
                  priorities,
                )}

                {renderTextField(
                  'story_points',
                  'Story Points',
                  issue.story_points === null
                    ? ''
                    : String(issue.story_points),
                )}

                {renderTextField(
                  'due_date',
                  'Due Date',
                  issue.due_date,
                )}
              </div>

              <div>
                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Sprint ID
                  </div>
                  <div>{issue.sprint_id ?? '—'}</div>
                </div>

                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Parent Issue ID
                  </div>
                  <div>
                    {issue.parent_id ? (
                      <Link
                        to={`/issues/${issue.parent_id}`}
                        className="text-blue-600 hover:underline"
                      >
                        {issue.parent_id}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>

                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Assignee
                  </div>
                  {isEditingAssignee ? (
                    <div className="space-y-2">
                      <UserPicker
                        users={users.filter((user) => user.is_active)}
                        value={assigneeDraft}
                        allowUnassigned
                        onChange={(value) =>
                          setAssigneeDraft(typeof value === 'number' ? value : null)
                        }
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void saveAssignee()}
                          disabled={isSavingField}
                          className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsEditingAssignee(false)}
                          disabled={isSavingField}
                          className="rounded border px-3 py-1"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAssigneeDraft(issue.assignee_id)
                        setIsEditingAssignee(true)
                      }}
                      className="rounded p-1 text-left hover:bg-gray-100"
                    >
                      {getUserName(issue.assignee_id)} <span className="text-gray-400">✎</span>
                    </button>
                  )}
                </div>

                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Reporter
                  </div>
                  <div>{getUserName(issue.reporter_id)}</div>
                </div>

                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Created
                  </div>
                  <div>{formatDate(issue.created_at)}</div>
                </div>

                <div className="border-b border-gray-200 py-3">
                  <div className="mb-2 text-sm font-medium text-gray-500">
                    Updated
                  </div>
                  <div>{formatDate(issue.updated_at)}</div>
                </div>
              </div>
            </div>

            <div className="mt-4">
              {renderTextField(
                'summary',
                'Summary',
                issue.summary,
              )}

              {renderTextField(
                'description',
                'Description',
                issue.description,
                true,
              )}

              {renderTextField(
                'acceptance_criteria',
                'Acceptance Criteria',
                issue.acceptance_criteria,
                true,
              )}
            </div>
          </section>
        </main>

        {/* Right column: collapsible panels */}

        <aside className="min-w-0 space-y-5">
          {/* Sub-tasks */}

          {['Story', 'Task', 'Bug'].includes(issue.issue_type) && (
            <section className="rounded-lg border border-gray-200 p-5">
              {renderPanelHeader(
                'Sub-tasks',
                subtasks.length,
                subtasksExpanded,
                () => setSubtasksExpanded(current => !current),
              )}

              {subtasksExpanded && (
                <div className="mt-4">
                  {subtasks.length > 0 ? (
                    <div className="divide-y divide-gray-200">
                      {subtasks.map(subtask => (
                        <div key={subtask.id} className="py-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Link
                              to={`/issues/${subtask.id}`}
                              className="font-medium text-blue-600 hover:underline"
                            >
                              {project?.key ?? issue.project_id}-{subtask.number}
                            </Link>

                            <span className="text-xs text-gray-500">
                              {subtask.status}
                            </span>
                          </div>

                          <Link
                            to={`/issues/${subtask.id}`}
                            className="mt-1 block text-sm hover:text-blue-600"
                          >
                            {subtask.summary}
                          </Link>

                          <div className="mt-1 text-xs text-gray-500">
                            Priority: {subtask.priority ?? '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">
                      У этой задачи пока нет подзадач.
                    </p>
                  )}

                  {!isCreatingSubtask && (
                    <button
                      onClick={() => {
                        setIsCreatingSubtask(true)
                        setActionError(null)
                      }}
                      className="mt-3 w-full rounded border border-dashed border-gray-300 px-3 py-2 text-sm text-blue-600 hover:bg-gray-50"
                    >
                      + Create Sub-Task
                    </button>
                  )}

                  {isCreatingSubtask && (
                    <div className="mt-4 space-y-3 border-t border-gray-200 pt-4">
                      <h3 className="font-medium">New Sub-task</h3>

                      <div>
                        <label className="mb-1 block text-sm text-gray-600">
                          Summary *
                        </label>

                        <input
                          autoFocus
                          value={subtaskSummary}
                          onChange={event =>
                            setSubtaskSummary(event.target.value)
                          }
                          placeholder="Enter sub-task summary"
                          className="w-full rounded border border-gray-300 p-2"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm text-gray-600">
                          Description
                        </label>

                        <textarea
                          value={subtaskDescription}
                          onChange={event =>
                            setSubtaskDescription(event.target.value)
                          }
                          rows={3}
                          placeholder="Enter description"
                          className="w-full rounded border border-gray-300 p-2"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-sm text-gray-600">
                          Priority
                        </label>

                        <select
                          value={subtaskPriority}
                          onChange={event =>
                            setSubtaskPriority(
                              event.target.value as NonNullable<IssueCreate['priority']>,
                            )
                          }
                          className="w-full rounded border border-gray-300 p-2"
                        >
                          {priorities.map(priority => (
                            <option key={priority} value={priority}>
                              {priority}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={handleCreateSubtask}
                          disabled={!subtaskSummary.trim() || isSavingSubtask}
                          className="rounded bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                        >
                          {isSavingSubtask ? 'Creating...' : 'Create'}
                        </button>

                        <button
                          onClick={() => {
                            setIsCreatingSubtask(false)
                            setSubtaskSummary('')
                            setSubtaskDescription('')
                            setSubtaskPriority('Medium')
                          }}
                          disabled={isSavingSubtask}
                          className="rounded border px-3 py-2 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Comments */}

          <section className="rounded-lg border border-gray-200 p-5">
            {renderPanelHeader(
              'Comments',
              comments.length,
              commentsExpanded,
              () => setCommentsExpanded(current => !current),
            )}

            {commentsExpanded && (
              <div className="mt-4">
                <div className="space-y-3">
                  <textarea
                    value={newComment}
                    onChange={event => setNewComment(event.target.value)}
                    placeholder="Write a comment..."
                    rows={3}
                    className="w-full rounded border border-gray-300 p-3"
                  />

                  <button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || isAddingComment}
                    className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50"
                  >
                    {isAddingComment ? 'Adding...' : 'Add comment'}
                  </button>
                </div>

                {sortedComments.length === 0 ? (
                  <p className="mt-4 text-sm text-gray-500">
                    No comments yet.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-gray-200">
                    {sortedComments.map(comment => (
                      <div key={comment.id} className="py-4">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs text-gray-500">
                            {getUserName(comment.author_id)}
                            {' · '}
                            {formatDate(comment.created_at)}
                          </div>

                          {editingCommentId !== comment.id && (
                            <div className="flex gap-3 text-sm">
                              <button
                                onClick={() => {
                                  setEditingCommentId(comment.id)
                                  setEditingCommentBody(comment.body)
                                }}
                                className="text-blue-600 hover:underline"
                              >
                                Edit
                              </button>

                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>

                        {editingCommentId === comment.id ? (
                          <div className="space-y-2">
                            <textarea
                              value={editingCommentBody}
                              onChange={event =>
                                setEditingCommentBody(event.target.value)
                              }
                              rows={3}
                              className="w-full rounded border border-gray-300 p-2"
                            />

                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveComment(comment.id)}
                                className="rounded bg-blue-600 px-3 py-1 text-sm text-white"
                              >
                                Save
                              </button>

                              <button
                                onClick={() => {
                                  setEditingCommentId(null)
                                  setEditingCommentBody('')
                                }}
                                className="rounded border px-3 py-1 text-sm"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-sm">
                            {comment.body}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* History */}

          <section className="rounded-lg border border-gray-200 p-5">
            {renderPanelHeader(
              'History',
              history.length,
              historyExpanded,
              () => setHistoryExpanded(current => !current),
            )}

            {historyExpanded && (
              <div className="mt-4">
                {history.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    No history yet.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {history.map(item => (
                      <div key={item.id} className="py-3">
                        <div className="mb-1 text-xs text-gray-500">
                          {formatDate(item.created_at)}
                          {' · '}
                          {getHistoryActorName(item.actor_id)}
                        </div>

                        {item.action === 'created' ? (
                          <p className="text-sm">Issue created</p>
                        ) : (
                          <div>
                            <p className="text-sm font-medium">
                              {item.field_name === 'assignee_id'
                                ? 'Assignee'
                                : item.field_name ?? item.action}
                            </p>

                            {item.field_name && (
                              <div className="mt-1 break-words text-sm">
                                <span className="text-gray-500">
                                  {getHistoryValue(item.field_name, item.old_value)}
                                </span>
                                {' → '}
                                <span>
                                  {getHistoryValue(item.field_name, item.new_value)}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
