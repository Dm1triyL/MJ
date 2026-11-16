import api from './client'
import type { User } from '../types/auth'

export type UserCreate = {
  username: string
  email: string
  full_name: string
  password: string
}

export type UserUpdate = {
  username?: string
  email?: string
  full_name?: string
  password?: string
  is_active?: boolean
}

export async function getUsers(activeOnly = false): Promise<User[]> {
  const response = await api.get<User[]>('/users', {
    params: activeOnly ? { active_only: true } : undefined,
  })
  return response.data
}

export async function createUser(payload: UserCreate): Promise<User> {
  const response = await api.post<User>('/users', payload)
  return response.data
}

export async function updateUser(
  userId: number,
  payload: UserUpdate,
): Promise<User> {
  const response = await api.patch<User>(`/users/${userId}`, payload)
  return response.data
}

export async function deleteUser(userId: number): Promise<void> {
  await api.delete(`/users/${userId}`)
}
