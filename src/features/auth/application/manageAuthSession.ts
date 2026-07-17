import type { ApiAuthUser } from '../infrastructure/authApi'
import { fetchUserByCredentials } from '../infrastructure/authApi'
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from '../infrastructure/authStorage'
import type {
  AuthSession,
  AuthUser,
  LoginCredentials,
} from '../domain/authSession'

const SESSION_DURATION_IN_MS = 1000 * 60 * 60 * 8

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid username or password.')
    this.name = 'InvalidCredentialsError'
  }
}

function normalizeUser(user: ApiAuthUser): AuthUser {
  return {
    id: String(user.id),
    username: user.name,
    email: user.email,
    avatar: user.avatar,
  }
}

function createSessionToken(user: AuthUser): string {
  const tokenSeed = `${user.id}:${Date.now()}:${crypto.randomUUID()}`
  return btoa(tokenSeed)
}

function createAuthSession(user: AuthUser): AuthSession {
  const issuedAt = new Date()
  const expiresAt = new Date(issuedAt.getTime() + SESSION_DURATION_IN_MS)

  return {
    token: createSessionToken(user),
    user,
    issuedAt: issuedAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
  }
}

function isValidAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const session = value as Partial<AuthSession>

  return (
    typeof session.token === 'string' &&
    typeof session.issuedAt === 'string' &&
    typeof session.expiresAt === 'string' &&
    typeof session.user?.id === 'string' &&
    typeof session.user?.username === 'string' &&
    typeof session.user?.email === 'string' &&
    typeof session.user?.avatar === 'string'
  )
}

export function isSessionExpired(
  session: AuthSession,
  now = Date.now(),
): boolean {
  return (
    Number.isNaN(Date.parse(session.expiresAt)) ||
    Date.parse(session.expiresAt) <= now
  )
}

export async function loginWithCredentials(
  credentials: LoginCredentials,
): Promise<AuthSession> {
  const user = await fetchUserByCredentials(credentials)

  if (!user) {
    clearAuthSession()
    throw new InvalidCredentialsError()
  }

  const session = createAuthSession(normalizeUser(user))
  saveAuthSession(session)

  return session
}

export function recoverAuthSession(): AuthSession | null {
  const storedSession = loadAuthSession()

  if (
    !storedSession ||
    !isValidAuthSession(storedSession) ||
    isSessionExpired(storedSession)
  ) {
    clearAuthSession()
    return null
  }

  return storedSession
}

export function logout(): void {
  clearAuthSession()
}

export function invalidateAuthSession(): void {
  clearAuthSession()
}
