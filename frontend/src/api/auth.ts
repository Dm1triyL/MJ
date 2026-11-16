import api from './client'
import type { AuthToken, User } from '../types/auth'

export async function login(username: string, password: string): Promise<AuthToken> {
  const response = await api.post<AuthToken>('/auth/login', {
    username,
    password,
  })

  return response.data
}

export async function register(payload: {
  username: string
  email: string
  full_name: string
  password: string
}): Promise<AuthToken> {
  const response = await api.post<AuthToken>('/auth/register', payload)
  return response.data
}

export async function getCurrentUser(): Promise<User> {
  const response = await api.get<User>('/auth/me')
  return response.data
}

export async function updateCurrentUser(payload: {
  username?: string
  email?: string
  full_name?: string
  password?: string
}): Promise<User> {
  const response = await api.patch<User>('/auth/me', payload)
  return response.data
}
