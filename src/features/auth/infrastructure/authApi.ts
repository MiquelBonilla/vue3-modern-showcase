import { HttpError, requestJson } from '../../../shared/lib/http'
import {
  expectApiObject,
  expectIdentifierField,
  expectStringField,
} from '../../../shared/lib/apiContract'
import type { LoginCredentials } from '../domain/authSession'

export interface ApiAuthUser {
  id: string | number
  name: string
  email: string
  avatar: string
}

function parseAuthUser(value: unknown): ApiAuthUser {
  const contract = 'auth user'
  const object = expectApiObject(value, contract)

  return {
    id: expectIdentifierField(object, 'id', contract),
    name: expectStringField(object, 'name', contract),
    email: expectStringField(object, 'email', contract),
    avatar: expectStringField(object, 'avatar', contract),
  }
}

export async function fetchUserByCredentials(
  credentials: LoginCredentials,
): Promise<ApiAuthUser | null> {
  try {
    const response = await requestJson('/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: credentials.username.trim(),
        password: credentials.password,
      }),
    })
    return parseAuthUser(response)
  } catch (error: unknown) {
    if (error instanceof HttpError && error.status === 401) {
      return null
    }

    throw error
  }
}
