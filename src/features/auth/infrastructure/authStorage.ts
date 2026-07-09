import type { AuthSession } from '../domain/authSession'

const AUTH_SESSION_STORAGE_KEY = 'vue3-modern-showcase.auth.session'

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }

  return window.localStorage
}

export function saveAuthSession(session: AuthSession): void {
  const storage = getStorage()

  if (!storage) {
    return
  }

  storage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session))
}

export function loadAuthSession(): AuthSession | null {
  const storage = getStorage()

  if (!storage) {
    return null
  }

  const rawSession = storage.getItem(AUTH_SESSION_STORAGE_KEY)

  if (!rawSession) {
    return null
  }

  try {
    return JSON.parse(rawSession) as AuthSession
  }
  catch {
    storage.removeItem(AUTH_SESSION_STORAGE_KEY)
    return null
  }
}

export function clearAuthSession(): void {
  const storage = getStorage()

  if (!storage) {
    return
  }

  storage.removeItem(AUTH_SESSION_STORAGE_KEY)
}
