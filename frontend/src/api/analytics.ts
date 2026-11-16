
import api from './client'

export interface AnalyticsSummary {
  total_issues: number
  completed_issues: number
  in_progress_issues: number
  overdue_issues: number
  completion_percentage: number
  total_story_points: number
  completed_story_points: number
}

export interface IssueStatusDistribution {
  status: string
  count: number
}

export interface IssuePriorityDistribution {
  priority: string
  count: number
}

export interface IssueTypeDistribution {
  issue_type: string
  count: number
}

export interface AnalyticsOverview {
  summary: AnalyticsSummary
  by_status: IssueStatusDistribution[]
  by_priority: IssuePriorityDistribution[]
  by_type: IssueTypeDistribution[]
}

export interface AnalyticsFilters {
  project_id?: number
  assignee_id?: number
}

export async function getAnalyticsOverview(
  filters: AnalyticsFilters = {},
): Promise<AnalyticsOverview> {
  const response = await api.get<AnalyticsOverview>(
    '/analytics/overview',
    {
      params: filters,
    },
  )

  return response.data
}
