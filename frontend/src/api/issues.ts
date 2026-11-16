
import api from './client'
import type { components } from '../types/api'

export type Issue = components['schemas']['IssueRead']
export type IssueCreate = components['schemas']['IssueCreate']
export type IssueUpdate = components['schemas']['IssueUpdate']
export type IssueHistory = components['schemas']['IssueHistoryRead']

export async function getIssues(projectId: number): Promise<Issue[]> {
  const response = await api.get<Issue[]>('/issues/', {
    params: { project_id: projectId },
  })

  return response.data
}

export async function getIssue(issueId: number): Promise<Issue> {
  const response = await api.get<Issue>(`/issues/${issueId}`)

  return response.data
}

export async function createIssue(issue: IssueCreate): Promise<Issue> {
  const response = await api.post<Issue>('/issues/', issue)

  return response.data
}

export async function updateIssue(
  issueId: number,
  issue: IssueUpdate,
): Promise<Issue> {
  const response = await api.patch<Issue>(
    `/issues/${issueId}`,
    issue,
  )

  return response.data
}

export async function deleteIssue(issueId: number): Promise<void> {
  await api.delete(`/issues/${issueId}`)
}

export async function getIssueHistory(
  issueId: number,
): Promise<IssueHistory[]> {
  const response = await api.get<IssueHistory[]>(
    `/issues/${issueId}/history/`,
  )

  return response.data
}

export interface IssueSearchFilters {
  project_id?: number
  status?: string
  priority?: string
  issue_type?: string
}

export async function searchIssues(
  filters: IssueSearchFilters = {},
): Promise<Issue[]> {
  const response = await api.get<Issue[]>('/issues/search', {
    params: filters,
  })

  return response.data
}
