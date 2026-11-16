export type User = {
  id: number
  username: string
  email: string
  full_name: string
  is_active: boolean
  created_at: string
}

export type AuthToken = {
  access_token: string
  token_type: string
  user: User
}
