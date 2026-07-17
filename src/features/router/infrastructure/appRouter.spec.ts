// @vitest-environment happy-dom

import { createMemoryHistory } from 'vue-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../auth/domain/authSession'

const recoverAuthSession = vi.fn<() => AuthSession | null>()

vi.mock('../../auth/application/manageAuthSession', () => ({
  recoverAuthSession,
}))

const { createAppRouter } = await import('./appRouter')

const session: AuthSession = {
  token: 'token',
  issuedAt: '2026-01-01T00:00:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: '1', username: 'alice', email: 'alice@example.com', avatar: '' },
}

describe('appRouter guards', () => {
  beforeEach(() => recoverAuthSession.mockReset())

  it.each(['/', '/posts/42'])(
    'redirects a guest away from protected path %s',
    async (path) => {
      recoverAuthSession.mockReturnValue(null)
      const router = createAppRouter(createMemoryHistory())
      await router.push(path)

      expect(router.currentRoute.value.name).toBe('login')
    },
  )

  it('redirects an authenticated user away from login', async () => {
    recoverAuthSession.mockReturnValue(session)
    const router = createAppRouter(createMemoryHistory())
    await router.push('/login')

    expect(router.currentRoute.value.name).toBe('home')
  })

  it('preserves a protected route and its params for a valid session', async () => {
    recoverAuthSession.mockReturnValue(session)
    const router = createAppRouter(createMemoryHistory())
    await router.push('/posts/42')

    expect(router.currentRoute.value.name).toBe('post-detail')
    expect(router.currentRoute.value.params.postId).toBe('42')
  })

  it('blocks a protected route when session recovery rejects an expired session', async () => {
    recoverAuthSession.mockReturnValue(null)
    const router = createAppRouter(createMemoryHistory())
    await router.push('/posts/expired')

    expect(recoverAuthSession).toHaveBeenCalled()
    expect(router.currentRoute.value.name).toBe('login')
  })

  it.each([
    [null, 'login'],
    [session, 'home'],
  ] as const)(
    'routes an unknown URL according to the recovered session',
    async (recoveredSession, expectedRoute) => {
      recoverAuthSession.mockReturnValue(recoveredSession)
      const router = createAppRouter(createMemoryHistory())
      await router.push('/does-not-exist')

      expect(router.currentRoute.value.name).toBe(expectedRoute)
    },
  )
})
