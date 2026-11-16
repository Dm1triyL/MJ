
import api from './client'
import type { components } from '../types/api'

export type Comment = components['schemas']['CommentRead']
export type CommentCreate = components['schemas']['CommentCreate']
export type CommentUpdate = components['schemas']['CommentUpdate']

export async function getComments(issueId: number): Promise<Comment[]> {
  const response = await api.get<Comment[]>(`/comments/issues/${issueId}/`)
  return response.data
}

export async function createComment(
  issueId: number,
  comment: CommentCreate,
): Promise<Comment> {
  const response = await api.post<Comment>(
    `/comments/issues/${issueId}/`,
    comment,
  )
  return response.data
}

export async function updateComment(
  commentId: number,
  comment: CommentUpdate,
): Promise<Comment> {
  const response = await api.patch<Comment>(
    `/comments/${commentId}`,
    comment,
  )
  return response.data
}

export async function deleteComment(commentId: number): Promise<void> {
  await api.delete(`/comments/${commentId}`)
}
