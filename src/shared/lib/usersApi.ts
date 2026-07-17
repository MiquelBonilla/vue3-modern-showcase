import { requestJson } from './http'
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

export function fetchUsersCollection(options: ResolveUsersOptions = {}): Promise<ApiUserRecord[]> {
  return requestJson<ApiUserRecord[]>('/users', { signal: options.signal })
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
