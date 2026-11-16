
import api from './client'
import type { components } from '../types/api'

export type Project = components['schemas']['ProjectRead']
export type ProjectCreate = components['schemas']['ProjectCreate']
export type ProjectUpdate = components['schemas']['ProjectUpdate']

export async function getProjects(): Promise<Project[]> {
  const response = await api.get<Project[]>('/projects/')
  return response.data
}

export async function createProject(
  project: ProjectCreate,
): Promise<Project> {
  const response = await api.post<Project>('/projects/', project)
  return response.data
}

export async function updateProject(
  projectId: number,
  project: ProjectUpdate,
): Promise<Project> {
  const response = await api.patch<Project>(
    `/projects/${projectId}`,
    project,
  )
  return response.data
}

export async function deleteProject(projectId: number): Promise<void> {
  await api.delete(`/projects/${projectId}`)
}
