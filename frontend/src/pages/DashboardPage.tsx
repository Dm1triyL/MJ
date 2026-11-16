
import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

import { getAnalyticsOverview } from '../api/analytics'
import type { AnalyticsOverview } from '../api/analytics'

import { getProjects } from '../api/projects'
import type { Project } from '../api/projects'

import { searchIssues } from '../api/issues'
import type { Issue } from '../api/issues'
import { getUsers } from '../api/users'
import UserPicker from '../components/UserPicker'
import type { User } from '../types/auth'

type ChartFilter = {
  kind: 'status' | 'priority' | 'type'
  value: string
  label: string
} | null

type Quadrant =
  | 'urgent-important'
  | 'not-urgent-important'
  | 'urgent-not-important'
  | 'not-urgent-not-important'

const CHART_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#64748b',
]

function isImportant(issue: Issue) {
  return issue.priority === 'High' || issue.priority === 'Highest'
}

function isUrgent(issue: Issue) {
  if (!issue.due_date) {
    return false
  }

  const [year, month, day] = issue.due_date
    .slice(0, 10)
    .split('-')
    .map(Number)

  const dueDate = new Date(year, month - 1, day)
  const today = new Date()

  today.setHours(0, 0, 0, 0)

  const daysUntilDue = Math.floor(
    (dueDate.getTime() - today.getTime()) / 86400000,
  )

  return daysUntilDue <= 3
}

function getQuadrant(issue: Issue): Quadrant {
  const urgent = isUrgent(issue)
  const important = isImportant(issue)

  if (urgent && important) return 'urgent-important'
  if (!urgent && important) return 'not-urgent-important'
  if (urgent && !important) return 'urgent-not-important'

  return 'not-urgent-not-important'
}

function IssueResults({
  title,
  issues,
}: {
  title: string
  issues: Issue[]
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h2 className="text-lg font-semibold text-slate-900 mb-4">
        {title} ({issues.length})
      </h2>

      {issues.length === 0 ? (
        <p className="text-sm text-slate-400">
          No issues found
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {issues.map((issue) => (
            <Link
              key={issue.id}
              to={`/issues/${issue.id}`}
              className="block py-3 hover:bg-slate-50 px-2 rounded-lg"
            >
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="font-medium text-blue-600">
                  {issue.summary}
                </span>

                <span className="text-xs text-slate-400">
                  Project {issue.project_id} · #{issue.number}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mt-2 text-xs">
                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded">
                  {issue.issue_type}
                </span>

                <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded">
                  {issue.status}
                </span>

                {issue.priority && (
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded">
                    {issue.priority}
                  </span>
                )}

                {issue.due_date && (
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded">
                    Due: {issue.due_date}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function DashboardPage() {
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [selectedUserId, setSelectedUserId] = useState<number | 'all'>('all')

  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingProjects, setIsLoadingProjects] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedChartFilter, setSelectedChartFilter] =
    useState<ChartFilter>(null)

  const [chartIssues, setChartIssues] = useState<Issue[]>([])
  const [isLoadingChartIssues, setIsLoadingChartIssues] = useState(false)

  const [matrixIssues, setMatrixIssues] = useState<Issue[]>([])
  const [selectedQuadrant, setSelectedQuadrant] =
    useState<Quadrant | null>(null)

  // Загрузка проектов
  useEffect(() => {
    async function loadProjects() {
      try {
        const data = await getProjects()
        setProjects(data)
      } catch (error) {
        console.error('Failed to load projects:', error)
      } finally {
        setIsLoadingProjects(false)
      }
    }

    loadProjects()
  }, [])

  useEffect(() => {
    async function loadUsers() {
      try {
        setUsers(await getUsers())
      } catch (error) {
        console.error('Failed to load users:', error)
      }
    }

    void loadUsers()
  }, [])

  // Загрузка аналитики
  useEffect(() => {
    async function loadAnalytics() {
      try {
        setIsLoading(true)
        setError(null)

        const data = await getAnalyticsOverview(
          {
            ...(selectedProjectId
              ? { project_id: Number(selectedProjectId) }
              : {}),
            ...(selectedUserId !== 'all'
              ? { assignee_id: selectedUserId }
              : {}),
          },
        )

        setAnalytics(data)
      } catch (error) {
        console.error('Failed to load analytics:', error)
        setError('Failed to load analytics.')
      } finally {
        setIsLoading(false)
      }
    }

    loadAnalytics()
  }, [selectedProjectId, selectedUserId])

  // Загрузка задач для матрицы
  useEffect(() => {
    async function loadMatrixIssues() {
      try {
        const data = await searchIssues(
          {
            ...(selectedProjectId
              ? { project_id: Number(selectedProjectId) }
              : {}),
            ...(selectedUserId !== 'all'
              ? { assignee_id: selectedUserId }
              : {}),
          },
        )

        setMatrixIssues(data)
      } catch (error) {
        console.error('Failed to load matrix issues:', error)
        setMatrixIssues([])
      }
    }

    loadMatrixIssues()
  }, [selectedProjectId, selectedUserId])

  // Загрузка задач при выборе элемента диаграммы
  useEffect(() => {
    async function loadChartIssues() {
      if (!selectedChartFilter) {
        setChartIssues([])
        return
      }

      try {
        setIsLoadingChartIssues(true)

        const filters = {
          ...(selectedProjectId
            ? { project_id: Number(selectedProjectId) }
            : {}),
          ...(selectedUserId !== 'all'
            ? { assignee_id: selectedUserId }
            : {}),
          ...(selectedChartFilter.kind === 'status'
            ? { status: selectedChartFilter.value }
            : {}),
          ...(selectedChartFilter.kind === 'priority'
            ? { priority: selectedChartFilter.value }
            : {}),
          ...(selectedChartFilter.kind === 'type'
            ? { issue_type: selectedChartFilter.value }
            : {}),
        }

        const data = await searchIssues(filters)
        setChartIssues(data)
      } catch (error) {
        console.error('Failed to load filtered issues:', error)
        setChartIssues([])
      } finally {
        setIsLoadingChartIssues(false)
      }
    }

    loadChartIssues()
  }, [selectedChartFilter, selectedProjectId, selectedUserId])

  function toggleChartFilter(next: NonNullable<ChartFilter>) {
    setSelectedQuadrant(null)

    setSelectedChartFilter((current) => {
      if (
        current?.kind === next.kind &&
        current.value === next.value
      ) {
        return null
      }

      return next
    })
  }

  function toggleQuadrant(quadrant: Quadrant) {
    setSelectedChartFilter(null)

    setSelectedQuadrant((current) =>
      current === quadrant ? null : quadrant,
    )
  }

  const summary = analytics?.summary

  const metrics = summary
    ? [
        { label: 'Total issues', value: summary.total_issues },
        { label: 'Completed', value: summary.completed_issues },
        { label: 'In progress', value: summary.in_progress_issues },
        { label: 'Overdue', value: summary.overdue_issues },
        {
          label: 'Completion',
          value: `${summary.completion_percentage}%`,
        },
        { label: 'Story points', value: summary.total_story_points },
      ]
    : []

  const statusChartData = analytics?.by_status.map((item) => ({
    name: item.status,
    count: item.count,
  })) ?? []

  const priorityChartData = analytics?.by_priority.map((item) => ({
    name: item.priority,
    count: item.count,
  })) ?? []

  const typeChartData = analytics?.by_type.map((item) => ({
    name: item.issue_type,
    count: item.count,
  })) ?? []

  const unresolvedMatrixIssues = matrixIssues.filter(
    (issue) => issue.status !== 'Done',
  )

  const quadrants = [
    {
      id: 'urgent-important' as const,
      title: 'Urgent & Important',
      description: 'Do first',
      color: 'border-red-300 bg-red-50',
    },
    {
      id: 'not-urgent-important' as const,
      title: 'Not urgent & Important',
      description: 'Schedule',
      color: 'border-blue-300 bg-blue-50',
    },
    {
      id: 'urgent-not-important' as const,
      title: 'Urgent & Not important',
      description: 'Delegate',
      color: 'border-amber-300 bg-amber-50',
    },
    {
      id: 'not-urgent-not-important' as const,
      title: 'Not urgent & Not important',
      description: 'Consider removing',
      color: 'border-slate-300 bg-slate-50',
    },
  ]

  const selectedQuadrantIssues = selectedQuadrant
    ? unresolvedMatrixIssues.filter(
        (issue) => getQuadrant(issue) === selectedQuadrant,
      )
    : []

  return (
    <div className="w-full p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Dashboard
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Overview of projects and progress
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="project-filter"
            className="text-sm font-medium text-slate-600"
          >
            Project
          </label>

          <select
            id="project-filter"
            value={selectedProjectId}
            onChange={(event) => {
              setSelectedProjectId(event.target.value)
              setSelectedChartFilter(null)
              setSelectedQuadrant(null)
            }}
            disabled={isLoadingProjects}
            className="min-w-52 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All projects</option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium text-slate-600">
            Assignee
          </label>
          <UserPicker
            users={users}
            value={selectedUserId}
            allowAll
            onChange={(value) => {
              if (value === 'all' || typeof value === 'number') {
                setSelectedUserId(value)
              }
              setSelectedChartFilter(null)
              setSelectedQuadrant(null)
            }}
          />
        </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
          Loading analytics...
        </div>
      ) : error || !analytics || !summary ? (
        <div className="bg-white rounded-xl border border-red-200 p-6 text-red-600">
          {error ?? 'No analytics data available.'}
        </div>
      ) : (
        <>
          {/* KPI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="bg-white rounded-xl border border-slate-200 p-5"
              >
                <p className="text-sm text-slate-500">
                  {metric.label}
                </p>

                <p className="text-3xl font-semibold text-slate-900 mt-2">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          {/* Story points */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Story points progress
              </h2>

              <span className="text-sm text-slate-500">
                {summary.completed_story_points} / {summary.total_story_points}
              </span>
            </div>

            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full"
                style={{
                  width: `${
                    summary.total_story_points > 0
                      ? (summary.completed_story_points /
                          summary.total_story_points) *
                        100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Issues by status
              </h2>

              {statusChartData.length === 0 ? (
                <p className="text-sm text-slate-400">No data available</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={statusChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      fill="#3b82f6"
                      radius={[5, 5, 0, 0]}
                      cursor="pointer"
                      onClick={(data) => {
                        const value = data?.payload?.name ?? data?.name

                        if (value) {
                          toggleChartFilter({
                            kind: 'status',
                            value,
                            label: `Status: ${value}`,
                          })
                        }
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Issues by priority
              </h2>

              {priorityChartData.length === 0 ? (
                <p className="text-sm text-slate-400">No data available</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                      cursor="pointer"
                      onClick={(data) => {
                        const value = data?.name ?? data?.payload?.name

                        if (value) {
                          toggleChartFilter({
                            kind: 'priority',
                            value,
                            label: `Priority: ${value}`,
                          })
                        }
                      }}
                    >
                      {priorityChartData.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">
                Issues by type
              </h2>

              {typeChartData.length === 0 ? (
                <p className="text-sm text-slate-400">No data available</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={typeChartData}
                      dataKey="count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                      cursor="pointer"
                      onClick={(data) => {
                        const value = data?.name ?? data?.payload?.name

                        if (value) {
                          toggleChartFilter({
                            kind: 'type',
                            value,
                            label: `Type: ${value}`,
                          })
                        }
                      }}
                    >
                      {typeChartData.map((item, index) => (
                        <Cell
                          key={item.name}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>

                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Chart results */}
          {selectedChartFilter && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">
                  {selectedChartFilter.label}
                </h2>

                <button
                  onClick={() => setSelectedChartFilter(null)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  Clear selection
                </button>
              </div>

              {isLoadingChartIssues ? (
                <p className="text-sm text-slate-500">
                  Loading issues...
                </p>
              ) : (
                <IssueResults
                  title="Matching issues"
                  issues={chartIssues}
                />
              )}
            </div>
          )}

          {/* Eisenhower matrix */}
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Eisenhower Matrix
              </h2>

              <p className="text-sm text-slate-500 mt-1">
                High and Highest priorities are considered important.
                Issues overdue or due within 3 days are considered urgent.
                Completed issues are excluded.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {quadrants.map((quadrant) => {
                const issues = unresolvedMatrixIssues.filter(
                  (issue) => getQuadrant(issue) === quadrant.id,
                )

                const isSelected = selectedQuadrant === quadrant.id

                return (
                  <button
                    key={quadrant.id}
                    onClick={() => toggleQuadrant(quadrant.id)}
                    className={`text-left rounded-xl border-2 p-5 transition ${
                      quadrant.color
                    } ${
                      isSelected
                        ? 'ring-2 ring-blue-500 border-blue-500'
                        : 'hover:shadow-sm'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {quadrant.title}
                        </h3>

                        <p className="text-sm text-slate-500 mt-1">
                          {quadrant.description}
                        </p>
                      </div>

                      <span className="text-2xl font-semibold text-slate-800">
                        {issues.length}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 mt-4">
                      Click to view issues
                    </p>
                  </button>
                )
              })}
            </div>

            {selectedQuadrant && (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    onClick={() => setSelectedQuadrant(null)}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Clear selection
                  </button>
                </div>

                <IssueResults
                  title={
                    quadrants.find(
                      (item) => item.id === selectedQuadrant,
                    )?.title ?? 'Selected quadrant'
                  }
                  issues={selectedQuadrantIssues}
                />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default DashboardPage
