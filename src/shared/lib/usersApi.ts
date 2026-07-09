import { requestJson } from './http'

export interface ApiUserRecord {
  id: string | number
  name: string
  email: string
  avatar: string
}

export interface UserProfile {
  id: string
  username: string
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

export async function fetchUsersByIds(userIds: Array<string | number>): Promise<ApiUserRecord[]> {
  const uniqueIds = [...new Set(userIds.map(String).filter(Boolean))]

  if (uniqueIds.length === 0) {
    return []
  }

  const params = new URLSearchParams()

  uniqueIds.forEach((id) => {
    params.append('id', id)
  })

  return requestJson<ApiUserRecord[]>(`/users?${params.toString()}`)
}

export async function resolveUsersDirectory(userIds: Array<string | number>): Promise<Map<string, UserProfile>> {
  const users = await fetchUsersByIds(userIds)

  return new Map(
    users.map((user) => {
      const profile = normalizeUserProfile(user)
      return [profile.id, profile]
    }),
  )
}
