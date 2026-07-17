// @vitest-environment happy-dom

import { createMemoryHistory } from 'vue-router'
import { afterEach, describe, expect, it } from 'vitest'
import type { AuthSession } from '../../auth/domain/authSession'
import {
  loadAuthSession,
  saveAuthSession,
} from '../../auth/infrastructure/authStorage'
import { createAppRouter } from './appRouter'

afterEach(() => window.localStorage.clear())

describe('appRouter session integration', () => {
  it('clears an expired stored session while redirecting protected navigation', async () => {
    const expiredSession: AuthSession = {
      token: 'expired-token',
      issuedAt: '2020-01-01T00:00:00.000Z',
      expiresAt: '2020-01-01T01:00:00.000Z',
      user: {
        id: '1',
        username: 'alice',
        email: 'alice@example.com',
        avatar: '',
      },
    }
    saveAuthSession(expiredSession)
    expect(loadAuthSession()).toEqual(expiredSession)
    const router = createAppRouter(createMemoryHistory())

    await router.push('/posts/42')

    expect(router.currentRoute.value.name).toBe('login')
    expect(loadAuthSession()).toBeNull()
  })
})
