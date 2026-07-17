// @vitest-environment happy-dom

import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../features/auth/domain/authSession'
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from '../../features/auth/infrastructure/authStorage'
import { flushPromises, mountComponent } from '../../shared/test/mountComponent'
import AppShell from './AppShell.vue'

const FIXED_NOW = new Date('2026-07-17T12:00:00.000Z')

function createSession(expiresInMs: number): AuthSession {
  return {
    token: 'session-token',
    issuedAt: FIXED_NOW.toISOString(),
    expiresAt: new Date(FIXED_NOW.getTime() + expiresInMs).toISOString(),
    user: {
      id: '1',
      username: 'alice',
      email: 'alice@example.com',
      avatar: '',
    },
  }
}

function createTestRouter(): Router {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: { template: '<main>Protected content</main>' },
        meta: { requiresAuth: true },
      },
      {
        path: '/login',
        name: 'login',
        component: { template: '<main>Login</main>' },
        meta: { publicOnly: true },
      },
    ],
  })
}

async function mountShell(session: AuthSession) {
  saveAuthSession(session)
  const router = createTestRouter()
  await router.push('/')
  await router.isReady()
  const replace = vi.spyOn(router, 'replace')
  const wrapper = await mountComponent(AppShell, { plugins: [router] })
  await flushPromises()

  return { router, replace, wrapper }
}

describe('AppShell session expiration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(FIXED_NOW)
    clearAuthSession()
  })

  afterEach(() => {
    clearAuthSession()
    vi.restoreAllMocks()
    vi.useRealTimers()
    document.body.innerHTML = ''
  })

  it('keeps a valid session visible before its expiration limit', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(1_000))

    await vi.advanceTimersByTimeAsync(999)
    await flushPromises()

    expect(wrapper.container.textContent).toContain('Signed in as')
    expect(router.currentRoute.value.name).toBe('home')
    expect(replace).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('clears and redirects once when the session reaches expiresAt', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(1_000))

    await vi.advanceTimersByTimeAsync(1_000)
    await flushPromises()

    expect(loadAuthSession()).toBeNull()
    expect(wrapper.container.textContent).not.toContain('Signed in as')
    expect(router.currentRoute.value.name).toBe('login')
    expect(replace).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('synchronizes immediately when an expired tab becomes visible', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(1_000))
    vi.setSystemTime(new Date(FIXED_NOW.getTime() + 2_000))
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')

    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    await flushPromises()

    expect(loadAuthSession()).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
    expect(replace).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('reprograms expiration after another tab updates storage', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(10_000))
    saveAuthSession(createSession(1_000))

    window.dispatchEvent(new StorageEvent('storage'))
    await vi.advanceTimersByTimeAsync(0)
    await flushPromises()
    await vi.advanceTimersByTimeAsync(1_000)
    await flushPromises()

    expect(loadAuthSession()).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
    expect(replace).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('invalidates immediately when another tab removes storage', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(10_000))
    clearAuthSession()

    window.dispatchEvent(new StorageEvent('storage'))
    await vi.advanceTimersByTimeAsync(0)
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('login')
    expect(replace).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('coalesces concurrent triggers into one redirect without losing synchronization', async () => {
    const { router, replace, wrapper } = await mountShell(createSession(10_000))
    clearAuthSession()

    window.dispatchEvent(new StorageEvent('storage'))
    window.dispatchEvent(new StorageEvent('storage'))
    await vi.advanceTimersByTimeAsync(0)
    await flushPromises()

    expect(loadAuthSession()).toBeNull()
    expect(router.currentRoute.value.name).toBe('login')
    expect(replace).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('cancels its timeout and listeners when unmounted', async () => {
    const { replace, wrapper } = await mountShell(createSession(1_000))
    wrapper.unmount()
    clearAuthSession()

    window.dispatchEvent(new StorageEvent('storage'))
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.runAllTimersAsync()
    await flushPromises()

    expect(vi.getTimerCount()).toBe(0)
    expect(replace).not.toHaveBeenCalled()
  })
})
