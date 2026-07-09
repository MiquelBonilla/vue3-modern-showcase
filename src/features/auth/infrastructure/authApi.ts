import { requestJson } from '../../../shared/lib/http'
import type { LoginCredentials } from '../domain/authSession'

export interface ApiAuthUser {
  id: string | number
  name: string
  password: string
  email: string
  avatar: string
}

function buildUsersQuery(credentials: LoginCredentials): string {
  const params = new URLSearchParams({
    name: credentials.username.trim(),
    password: credentials.password,
  })

  return `/users?${params.toString()}`
}

export async function fetchUserByCredentials(credentials: LoginCredentials): Promise<ApiAuthUser | null> {
  const users = await requestJson<ApiAuthUser[]>(buildUsersQuery(credentials))
  return users[0] ?? null
}
