import { HttpError, requestJson } from '../../../shared/lib/http'
import type { LoginCredentials } from '../domain/authSession'

export interface ApiAuthUser {
  id: string | number
  name: string
  email: string
  avatar: string
}

export async function fetchUserByCredentials(credentials: LoginCredentials): Promise<ApiAuthUser | null> {
  try {
    return await requestJson<ApiAuthUser>('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: credentials.username.trim(),
        password: credentials.password,
      }),
    })
  }
  catch (error: unknown) {
    if (error instanceof HttpError && error.status === 401) {
      return null
    }

    throw error
  }
}
