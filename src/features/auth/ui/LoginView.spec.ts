// @vitest-environment happy-dom

import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  flushPromises,
  mountComponent,
} from '../../../shared/test/mountComponent'

const { default: LoginView } = await import('./LoginView.vue')

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<p>Home</p>' } },
      {
        path: '/login',
        name: 'login',
        component: { template: '<p>Login</p>' },
      },
    ],
  })
}

const mounted: Array<() => void> = []
afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  window.localStorage.clear()
  vi.unstubAllGlobals()
})
beforeEach(() => vi.stubGlobal('fetch', vi.fn()))

async function fillAndSubmit(
  container: HTMLElement,
  username = '  alice  ',
  password = 'secret',
) {
  const usernameInput = container.querySelector<HTMLInputElement>(
    'input[name="username"]',
  )!
  const passwordInput = container.querySelector<HTMLInputElement>(
    'input[name="password"]',
  )!
  usernameInput.value = username
  usernameInput.dispatchEvent(new Event('input', { bubbles: true }))
  passwordInput.value = password
  passwordInput.dispatchEvent(new Event('input', { bubbles: true }))
  container.querySelector<HTMLButtonElement>('button[type="submit"]')!.click()
}

describe('LoginView', () => {
  it('normalizes credentials, blocks duplicate work and navigates once after success', async () => {
    let resolveLogin!: (response: Response) => void
    vi.mocked(fetch).mockReturnValue(
      new Promise((resolve) => {
        resolveLogin = resolve
      }),
    )
    const router = createTestRouter()
    const push = vi.spyOn(router, 'push')
    const wrapper = await mountComponent(LoginView, { plugins: [router] })
    mounted.push(wrapper.unmount)
    await fillAndSubmit(wrapper.container)
    await flushPromises()

    expect(fetch).toHaveBeenCalledOnce()
    const requestInit = vi.mocked(fetch).mock.calls[0][1]
    expect(JSON.parse(String(requestInit?.body))).toEqual({
      username: 'alice',
      password: 'secret',
    })
    expect(
      [...wrapper.container.querySelectorAll('input, button')].every(
        (control) => (control as HTMLInputElement).disabled,
      ),
    ).toBe(true)
    wrapper.container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect(fetch).toHaveBeenCalledOnce()

    resolveLogin(
      new Response(
        JSON.stringify({
          id: 1,
          name: 'alice',
          email: 'alice@example.com',
          avatar: '',
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )
    await flushPromises()
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith({ name: 'home' })
  })

  async function expectFailedLogin(message: string) {
    const wrapper = await mountComponent(LoginView, {
      plugins: [createTestRouter()],
    })
    mounted.push(wrapper.unmount)
    await fillAndSubmit(wrapper.container)
    await flushPromises()

    expect(
      wrapper.container.querySelector('[role="alert"]')?.textContent,
    ).toContain(message)
    expect(
      [...wrapper.container.querySelectorAll('input, button')].every(
        (control) => !(control as HTMLInputElement).disabled,
      ),
    ).toBe(true)
  }

  it('announces invalid credentials and restores the form', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: 'Invalid username or password.' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    await expectFailedLogin('Invalid username or password.')
  })

  it('announces a transport error and restores the form', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: 'Network unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    await expectFailedLogin('Network unavailable')
  })
})
