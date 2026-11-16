
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'

import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from '../api/projects'

import type {
  Project,
  ProjectCreate,
} from '../api/projects'

function ProjectsListPage() {
  const navigate = useNavigate()
  const [projects, setProjects] = useState<Project[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editingProjectId, setEditingProjectId] = useState<number | null>(null)
  const [deletingProjectId, setDeletingProjectId] = useState<number | null>(null)

  const [formData, setFormData] = useState<ProjectCreate>({
    name: '',
    key: '',
    description: '',
    status: 'active',
  })

  function resetForm() {
    setFormData({
      name: '',
      key: '',
      description: '',
      status: 'active',
    })
    setEditingProjectId(null)
    setIsFormOpen(false)
  }

  useEffect(() => {
    async function loadProjects() {
      try {
        const data = await getProjects()
        setProjects(data)
      } catch (err) {
        setError('Не удалось загрузить проекты. Проверьте подключение к Backend.')
        console.error('Error loading projects:', err)
      } finally {
        setIsLoading(false)
      }
    }

    loadProjects()
  }, [])

  function handleOpenCreateForm() {
    if (isFormOpen && editingProjectId === null) {
      resetForm()
      return
    }

    setError(null)
    setEditingProjectId(null)
    setFormData({
      name: '',
      key: '',
      description: '',
      status: 'active',
    })
    setIsFormOpen(true)
  }

  function handleEditProject(project: Project) {
    setError(null)
    setEditingProjectId(project.id)

    setFormData({
      name: project.name,
      key: project.key,
      description: project.description ?? '',
      status: project.status,
    })

    setIsFormOpen(true)
  }

  async function handleSubmitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setIsSaving(true)
    setError(null)

    try {
      if (editingProjectId !== null) {
        const updatedProject = await updateProject(editingProjectId, {
          name: formData.name,
          description: formData.description,
          status: formData.status,
        })

        setProjects((currentProjects) =>
          currentProjects.map((project) =>
            project.id === editingProjectId ? updatedProject : project,
          ),
        )
      } else {
        const newProject = await createProject(formData)

        setProjects((currentProjects) => [
          ...currentProjects,
          newProject,
        ])
      }

      resetForm()
    } catch (err) {
      setError(
        editingProjectId !== null
          ? 'Не удалось обновить проект. Проверьте введённые данные.'
          : 'Не удалось создать проект. Проверьте название и уникальность ключа.',
      )
      console.error('Error saving project:', err)
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteProject(project: Project) {
    const confirmed = window.confirm(
      `Удалить проект "${project.name}"? Все связанные задачи, спринты и комментарии также будут удалены.`,
    )

    if (!confirmed) {
      return
    }

    setDeletingProjectId(project.id)
    setError(null)

    try {
      await deleteProject(project.id)

      setProjects((currentProjects) =>
        currentProjects.filter((item) => item.id !== project.id),
      )
    } catch (err) {
      setError('Не удалось удалить проект.')
      console.error('Error deleting project:', err)
    } finally {
      setDeletingProjectId(null)
    }
  }

  return (
    <main className="flex-1 p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">My projects</h2>
          <p className="mt-2 text-slate-500">
            Manage your projects and track their progress.
          </p>
        </div>

        <button
          onClick={handleOpenCreateForm}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          {isFormOpen && editingProjectId === null
            ? 'Cancel'
            : 'Create project'}
        </button>
      </div>

      {isFormOpen && (
        <form
          onSubmit={handleSubmitProject}
          className="mb-6 bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h3 className="text-lg font-semibold text-slate-800">
            {editingProjectId !== null ? 'Edit project' : 'New project'}
          </h3>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Project name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={formData.name}
              onChange={(event) =>
                setFormData({ ...formData, name: event.target.value })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="My new project"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Project key
            </label>
            <input
              type="text"
              required
              maxLength={10}
              disabled={editingProjectId !== null}
              value={formData.key}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  key: event.target.value.toUpperCase(),
                })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
              placeholder="MYP"
            />
            {editingProjectId !== null && (
              <p className="mt-1 text-xs text-slate-400">
                Project key cannot be changed.
              </p>
            )}
            {editingProjectId === null && (
              <p className="mt-1 text-xs text-slate-400">
                A short unique identifier for the project.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description ?? ''}
              onChange={(event) =>
                setFormData({ ...formData, description: event.target.value })
              }
              rows={3}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Project description..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(event) =>
                setFormData({
                  ...formData,
                  status: event.target.value as Project['status'],
                })
              }
              className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Active</option>
              <option value="on_hold">On hold</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving
                ? 'Saving...'
                : editingProjectId !== null
                  ? 'Save changes'
                  : 'Create'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="mb-4 p-4 bg-red-50 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="text-slate-500">Loading projects...</div>
      )}

      {!isLoading && projects.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <h3 className="text-lg font-semibold text-slate-700">
            No projects yet
          </h3>
          <p className="mt-2 text-slate-500">
            Create your first project to get started.
          </p>
        </div>
      )}

      {!isLoading && projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => navigate(`/projects/${project.id}/board`)}
              className="cursor-pointer bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  <Link
                    to={`/projects/${project.id}/board`}
                    onClick={(event) => event.stopPropagation()}
                    className="hover:text-blue-600"
                  >
                    {project.name}
                  </Link>
                </h3>

                <span className="text-xs font-medium px-2 py-1 rounded bg-slate-100 text-slate-600">
                  {project.status.replace('_', ' ')}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-500">
                {project.description || 'No description'}
              </p>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-sm font-semibold text-blue-600">
                  {project.key}
                </span>

                <span className="text-xs text-slate-400">
                  Project #{project.id}
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
  <div className="flex gap-4">
    <Link
      to={`/projects/${project.id}`}
      onClick={(event) => event.stopPropagation()}
      className="text-sm font-medium text-blue-600 hover:text-blue-700"
    >
      Open project →
    </Link>

    <Link
      to={`/projects/${project.id}/board`}
      onClick={(event) => event.stopPropagation()}
      className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
    >
      Open board →
    </Link>
  </div>

  <div className="flex justify-end gap-2">
                  <button
                    onClick={(event) => {
                      event.stopPropagation()
                      handleEditProject(project)
                    }}
                    className="px-3 py-1.5 text-sm border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  <button
                    onClick={(event) => {
                      event.stopPropagation()
                      void handleDeleteProject(project)
                    }}
                    disabled={deletingProjectId === project.id}
                    className="px-3 py-1.5 text-sm border border-red-200 text-red-600 rounded-lg hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingProjectId === project.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  )
}

export default ProjectsListPage
