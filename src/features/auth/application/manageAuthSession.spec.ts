import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../domain/authSession'
import { fetchUserByCredentials } from '../infrastructure/authApi'
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from '../infrastructure/authStorage'
import {
  InvalidCredentialsError,
  invalidateAuthSession,
  loginWithCredentials,
  logout,
  recoverAuthSession,
} from './manageAuthSession'

vi.mock('../infrastructure/authApi', () => ({
  fetchUserByCredentials: vi.fn(),
}))

vi.mock('../infrastructure/authStorage', () => ({
  clearAuthSession: vi.fn(),
  loadAuthSession: vi.fn(),
  saveAuthSession: vi.fn(),
}))

const FIXED_NOW = new Date('2026-07-13T10:00:00.000Z')
const SESSION_DURATION_IN_MS = 8 * 60 * 60 * 1000

function createStoredSession(
  overrides: Partial<AuthSession> = {},
): AuthSession {
  return {
    token: 'stored-token',
    user: {
      id: '1',
      username: 'alice',
      email: 'alice@example.com',
      avatar: '/alice.svg',
    },
    issuedAt: new Date(FIXED_NOW.getTime() - 1000).toISOString(),
    expiresAt: new Date(FIXED_NOW.getTime() + 60_000).toISOString(),
    ...overrides,
  }
}

describe('manageAuthSession', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(FIXED_NOW)
    vi.stubGlobal('crypto', {
      randomUUID: vi.fn(() => 'fixed-uuid'),
    })
    vi.stubGlobal(
      'btoa',
      vi.fn(() => 'encoded-token'),
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.resetAllMocks()
  })

  it('normalizes and persists a valid login session', async () => {
    vi.mocked(fetchUserByCredentials).mockResolvedValue({
      id: 7,
      name: 'carla',
      email: 'carla@example.com',
      avatar: '/carla.svg',
    })

    const session = await loginWithCredentials({
      username: 'carla',
      password: 'carla123',
    })

    expect(session).toEqual({
      token: 'encoded-token',
      user: {
        id: '7',
        username: 'carla',
        email: 'carla@example.com',
        avatar: '/carla.svg',
      },
      issuedAt: FIXED_NOW.toISOString(),
      expiresAt: new Date(
        FIXED_NOW.getTime() + SESSION_DURATION_IN_MS,
      ).toISOString(),
    })
    expect(btoa).toHaveBeenCalledWith(`7:${FIXED_NOW.getTime()}:fixed-uuid`)
    expect(saveAuthSession).toHaveBeenCalledWith(session)
    expect(clearAuthSession).not.toHaveBeenCalled()
  })

  it('clears storage and rejects invalid credentials', async () => {
    vi.mocked(fetchUserByCredentials).mockResolvedValue(null)

    await expect(
      loginWithCredentials({
        username: 'missing',
        password: 'invalid',
      }),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)

    expect(clearAuthSession).toHaveBeenCalledOnce()
    expect(saveAuthSession).not.toHaveBeenCalled()
  })

  it('recovers a valid stored session without rewriting it', () => {
    const storedSession = createStoredSession()
    vi.mocked(loadAuthSession).mockReturnValue(storedSession)

    expect(recoverAuthSession()).toBe(storedSession)
    expect(clearAuthSession).not.toHaveBeenCalled()
    expect(saveAuthSession).not.toHaveBeenCalled()
  })

  it('clears a malformed stored session', () => {
    vi.mocked(loadAuthSession).mockReturnValue({
      ...createStoredSession(),
      user: {
        id: '1',
        username: 'alice',
      },
    } as AuthSession)

    expect(recoverAuthSession()).toBeNull()
    expect(clearAuthSession).toHaveBeenCalledOnce()
  })

  it('clears an expired stored session', () => {
    vi.mocked(loadAuthSession).mockReturnValue(
      createStoredSession({
        expiresAt: new Date(FIXED_NOW.getTime() - 1).toISOString(),
      }),
    )

    expect(recoverAuthSession()).toBeNull()
    expect(clearAuthSession).toHaveBeenCalledOnce()
  })

  it.each([
    ['logout', logout],
    ['invalidation', invalidateAuthSession],
  ])('clears storage on explicit %s', (_label, clearSession) => {
    clearSession()

    expect(clearAuthSession).toHaveBeenCalledOnce()
  })
})
