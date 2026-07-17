import { requestJson } from './http'
import {
  expectApiArray,
  expectApiObject,
  expectIdentifierField,
  expectStringField,
} from './apiContract'
import type { UserProfile } from '../domain/userProfile'

export interface ApiUserRecord {
  id: string | number
  name: string
  email: string
  avatar: string
}

export function normalizeUserProfile(user: ApiUserRecord): UserProfile {
  return {
    id: String(user.id),
    username: user.name,
    email: user.email,
    avatar: user.avatar,
  }
}

export interface ResolveUsersOptions {
  signal?: AbortSignal
}

function parseUser(value: unknown, path: string): ApiUserRecord {
  const contract = 'users collection'
  const object = expectApiObject(value, contract, path)
  return {
    id: expectIdentifierField(object, 'id', contract, path),
    name: expectStringField(object, 'name', contract, path),
    email: expectStringField(object, 'email', contract, path),
    avatar: expectStringField(object, 'avatar', contract, path),
  }
}

export async function fetchUsersCollection(
  options: ResolveUsersOptions = {},
): Promise<ApiUserRecord[]> {
  const response = await requestJson('/users', { signal: options.signal })
  return expectApiArray(response, 'users collection').map((user, index) =>
    parseUser(user, `[${index}]`),
  )
}

export async function resolveUsersDirectory(
  userIds: Array<string | number>,
  options: ResolveUsersOptions = {},
): Promise<Map<string, UserProfile>> {
  const requestedIds = new Set(userIds.map(String).filter(Boolean))

  if (requestedIds.size === 0) {
    return new Map()
  }

  const users = await fetchUsersCollection(options)

  return new Map(
    users
      .filter((user) => requestedIds.has(String(user.id)))
      .map((user) => {
        const profile = normalizeUserProfile(user)
        return [profile.id, profile]
      }),
  )
}
