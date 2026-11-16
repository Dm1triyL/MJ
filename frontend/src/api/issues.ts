
import api from './client'
import type { components } from '../types/api'

export type Issue = components['schemas']['IssueRead']
export type IssueHistory = components['schemas']['IssueHistoryRead']

export type IssueCreate = {
  project_id: number
  parent_id?: number | null
  issue_type: 'Epic' | 'Story' | 'Task' | 'Bug' | 'Sub-task'
  summary: string
  description?: string | null
  acceptance_criteria?: string | null
  status: 'Backlog' | 'To Do' | 'In Progress' | 'Review' | 'Done'
  priority?: 'Lowest' | 'Low' | 'Medium' | 'High' | 'Highest' | null
  story_points?: number | null
  sprint_id?: number | null
  assignee_id?: number | null
  reporter_id?: number | null
  due_date?: string | null
}

export type IssueUpdate = {
  parent_id?: number | null
  issue_type?: 'Epic' | 'Story' | 'Task' | 'Bug' | 'Sub-task' | null
  summary?: string | null
  description?: string | null
  acceptance_criteria?: string | null
  status?: 'Backlog' | 'To Do' | 'In Progress' | 'Review' | 'Done' | null
  priority?: 'Lowest' | 'Low' | 'Medium' | 'High' | 'Highest' | null
  story_points?: number | null
  sprint_id?: number | null
  assignee_id?: number | null
  due_date?: string | null
}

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
  assignee_id?: number
  reporter_id?: number
}

export async function searchIssues(
  filters: IssueSearchFilters = {},
): Promise<Issue[]> {
  const response = await api.get<Issue[]>('/issues/search', {
    params: filters,
  })

  return response.data
}
