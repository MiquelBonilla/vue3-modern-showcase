// @vitest-environment happy-dom

import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CommentRecord } from '../domain/comment'
import { mountComponent } from '../../../shared/test/mountComponent'
import CommentCard from './CommentCard.vue'

const comment: CommentRecord = {
  id: '10',
  postId: '1',
  userId: '1',
  body: 'Original body',
  createdAt: '2026-01-01T00:00:00.000Z',
  author: {
    id: '1',
    username: 'alice',
    email: 'alice@example.com',
    avatar: '',
  },
}
const baseProps = {
  comment,
  canManage: true,
  isEditing: false,
  isDeletePending: false,
  isBusy: false,
  isUpdating: false,
  isDeleting: false,
  editBody: '',
  editValidationMessage: '',
  actionError: '',
  sessionExpired: false,
  formattedDate: 'Jan 1, 2026',
}
const router = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/login',
        name: 'login',
        component: { template: '<p>Login</p>' },
      },
    ],
  })
const mounted: Array<() => void> = []
afterEach(() => mounted.splice(0).forEach((unmount) => unmount()))

describe('CommentCard', () => {
  it('hides management actions for a comment owned by another user', async () => {
    const wrapper = await mountComponent(CommentCard, {
      plugins: [router()],
      props: { ...baseProps, canManage: false },
    })
    mounted.push(wrapper.unmount)
    expect(wrapper.container.textContent).toContain('Original body')
    expect(wrapper.container.querySelector('button')).toBeNull()
    expect(
      wrapper.container.querySelector('time')?.getAttribute('datetime'),
    ).toBe(comment.createdAt)
  })

  it('emits accessible edit and delete transitions', async () => {
    const onStartEdit = vi.fn()
    const onRequestDelete = vi.fn()
    const wrapper = await mountComponent(CommentCard, {
      plugins: [router()],
      props: { ...baseProps, onStartEdit, onRequestDelete },
    })
    mounted.push(wrapper.unmount)
    const buttons = [...wrapper.container.querySelectorAll('button')]
    buttons.find((button) => button.textContent?.trim() === 'Edit')!.click()
    buttons.find((button) => button.textContent?.trim() === 'Delete')!.click()
    expect(onStartEdit).toHaveBeenCalledOnce()
    expect(onRequestDelete).toHaveBeenCalledOnce()
    expect(buttons[0].getAttribute('aria-label')).toContain('alice')
  })

  it('emits edited text and blocks mutation controls while busy', async () => {
    const onUpdate = vi.fn()
    const onClear = vi.fn()
    const onSave = vi.fn()
    const wrapper = await mountComponent(CommentCard, {
      plugins: [router()],
      props: {
        ...baseProps,
        isEditing: true,
        isBusy: true,
        isUpdating: true,
        editBody: 'Original body',
        editValidationMessage: 'Required',
        'onUpdate:editBody': onUpdate,
        onClearEditValidation: onClear,
        onSaveEdit: onSave,
      },
    })
    mounted.push(wrapper.unmount)
    const textarea = wrapper.container.querySelector('textarea')!
    textarea.value = 'Edited body'
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    wrapper.container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    expect(onUpdate).toHaveBeenCalledWith('Edited body')
    expect(onClear).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledOnce()
    expect(
      [...wrapper.container.querySelectorAll('button')].every(
        (button) => button.disabled,
      ),
    ).toBe(true)
    expect(
      wrapper.container.querySelector('[role="alert"]')?.textContent,
    ).toContain('Required')
  })

  it('exposes labelled delete confirmation, progress and confirm/cancel events', async () => {
    const onConfirmDelete = vi.fn()
    const onCancelDelete = vi.fn()
    const wrapper = await mountComponent(CommentCard, {
      plugins: [router()],
      props: {
        ...baseProps,
        isDeletePending: true,
        isBusy: true,
        isDeleting: true,
        onConfirmDelete,
        onCancelDelete,
      },
    })
    mounted.push(wrapper.unmount)
    const group = wrapper.container.querySelector('[role="group"]')!
    const buttons = [...group.querySelectorAll('button')]

    expect(group.getAttribute('aria-label')).toContain('alice')
    expect(group.textContent).toContain('cannot be undone')
    expect(buttons[0].textContent).toContain('Deleting...')
    expect(buttons.every((button) => button.disabled)).toBe(true)

    await wrapper.update({ isBusy: false, isDeleting: false })
    buttons[0].click()
    buttons[1].click()
    expect(onConfirmDelete).toHaveBeenCalledOnce()
    expect(onCancelDelete).toHaveBeenCalledOnce()
  })

  it('announces an expired-session action error with a sign-in link', async () => {
    const wrapper = await mountComponent(CommentCard, {
      plugins: [router()],
      props: {
        ...baseProps,
        actionError: 'Your session has expired.',
        sessionExpired: true,
      },
    })
    mounted.push(wrapper.unmount)

    expect(
      wrapper.container.querySelector('[role="alert"]')?.textContent,
    ).toContain('Your session has expired.')
    expect(
      wrapper.container.querySelector('[role="alert"] a')?.textContent,
    ).toContain('Sign in')
    expect(
      wrapper.container.querySelector('[role="alert"] a')?.getAttribute('href'),
    ).toBe('/login')
  })
})
