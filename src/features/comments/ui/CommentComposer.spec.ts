// @vitest-environment happy-dom

import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountComponent } from '../../../shared/test/mountComponent'
import CommentComposer from './CommentComposer.vue'

function testRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/login',
        name: 'login',
        component: { template: '<p>Login</p>' },
      },
    ],
  })
}

const mounted: Array<() => void> = []
afterEach(() => mounted.splice(0).forEach((unmount) => unmount()))

describe('CommentComposer', () => {
  it('emits the body update, input and submit contracts', async () => {
    const onUpdate = vi.fn()
    const onInput = vi.fn()
    const onSubmit = vi.fn()
    const wrapper = await mountComponent(CommentComposer, {
      plugins: [testRouter()],
      props: {
        body: '',
        validationMessage: '',
        submissionError: '',
        successMessage: '',
        isSubmitting: false,
        isSessionExpired: false,
        isDisabled: false,
        'onUpdate:body': onUpdate,
        onInput,
        onSubmit,
      },
    })
    mounted.push(wrapper.unmount)
    const textarea = wrapper.container.querySelector('textarea')!
    textarea.value = 'A useful comment'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    wrapper.container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))

    expect(onUpdate).toHaveBeenCalledWith('A useful comment')
    expect(onInput).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('announces publishing and expired-session feedback while blocking controls', async () => {
    const wrapper = await mountComponent(CommentComposer, {
      plugins: [testRouter()],
      props: {
        body: 'Body',
        validationMessage: '',
        submissionError: 'Session expired',
        successMessage: '',
        isSubmitting: true,
        isSessionExpired: true,
        isDisabled: true,
      },
    })
    mounted.push(wrapper.unmount)

    expect(wrapper.container.querySelector('textarea')!.disabled).toBe(true)
    expect(wrapper.container.querySelector('button')!.textContent).toContain(
      'Publishing...',
    )
    expect(
      wrapper.container.querySelector('[role="alert"]')?.textContent,
    ).toContain('Session expired')
    expect(wrapper.container.querySelector('a')?.getAttribute('href')).toBe(
      '/login',
    )
  })
})
