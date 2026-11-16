
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'

import { getProjects } from '../api/projects'
import type { Project } from '../api/projects'

import { getIssues, deleteIssue } from '../api/issues'
import type { Issue } from '../api/issues'

function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>()

  const [project, setProject] = useState<Project | null>(null)
  const [issues, setIssues] = useState<Issue[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [deletingIssueId, setDeletingIssueId] = useState<number | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  // Загрузка проекта и его задач
  useEffect(() => {
    async function loadProject() {
      if (!projectId || !Number.isInteger(Number(projectId))) {
        setError('Invalid project ID.')
        setIsLoading(false)
        return
      }

      try {
        const projectIdNumber = Number(projectId)

        const [projects, projectIssues] = await Promise.all([
          getProjects(),
          getIssues(projectIdNumber),
        ])

        const currentProject = projects.find(
          (item) => item.id === projectIdNumber,
        )

        if (!currentProject) {
          setError('Project not found.')
          return
        }

        setProject(currentProject)
        setIssues(projectIssues)
      } catch (err) {
        setError('Failed to load project data.')
        console.error('Error loading project:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadProject()
  }, [projectId])

  // Удаление задачи
  async function handleDeleteIssue(issueId: number) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this issue? This action cannot be undone.',
    )

    if (!confirmed) return

    setDeletingIssueId(issueId)
    setDeleteError(null)

    try {
      await deleteIssue(issueId)

      setIssues((currentIssues) =>
        currentIssues.filter((issue) => issue.id !== issueId),
      )
    } catch (err) {
      console.error('Error deleting issue:', err)
      setDeleteError('Failed to delete issue.')
    } finally {
      setDeletingIssueId(null)
    }
  }

  if (isLoading) {
    return <main className="flex-1 p-8">Loading project...</main>
  }

  if (error || !project) {
    return (
      <main className="flex-1 p-8">
        <p className="text-red-600">{error || 'Project not found.'}</p>

        <Link to="/projects" className="text-blue-600 hover:underline">
          Back to projects
        </Link>
      </main>
    )
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-6">
        <Link
          to="/projects"
          className="text-sm text-blue-600 hover:underline"
        >
          ← Projects
        </Link>

        <div className="mt-3">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800">
              {project.name}
            </h2>

            <span className="text-sm font-semibold px-2 py-1 rounded bg-slate-100 text-slate-600">
              {project.key}
            </span>
          </div>

          <p className="mt-2 text-slate-500">
            {project.description || 'No description'}
          </p>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold text-slate-800">
            Issues
          </h3>

          <span className="text-sm text-slate-500">
            {issues.length} issues
          </span>
        </div>

        <Link
          to={`/projects/${project.id}/issues/new`}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Create issue
        </Link>
      </div>

      {deleteError && (
        <p className="mb-4 text-sm text-red-600">
          {deleteError}
        </p>
      )}

      {issues.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h3 className="font-semibold text-slate-700">
            No issues yet
          </h3>

          <p className="mt-2 text-slate-500">
            Create your first issue to get started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Sprint</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {issues.map((issue) => (
                <tr
                  key={issue.id}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                >
                  <td className="px-4 py-3 font-medium">
                    <Link
                      to={`/issues/${issue.id}`}
                      className="text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {project.key}-{issue.number}
                    </Link>
                  </td>

                  <td className="px-4 py-3 text-slate-600">
                    {issue.issue_type}
                  </td>

                  <td className="px-4 py-3 font-medium text-slate-800">
                    {issue.summary}
                  </td>

                  <td className="px-4 py-3">
                    {issue.status}
                  </td>

                  <td className="px-4 py-3 text-slate-600">
                    {issue.priority || '—'}
                  </td>

                  <td className="px-4 py-3 text-slate-600">
                    {issue.sprint_id ?? 'Backlog'}
                  </td>

                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleDeleteIssue(issue.id)}
                      disabled={deletingIssueId === issue.id}
                      className="text-red-600 hover:text-red-800 disabled:opacity-50"
                    >
                      {deletingIssueId === issue.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default ProjectDetailsPage
