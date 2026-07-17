// @vitest-environment happy-dom

import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthSession } from '../../auth/domain/authSession'
import type {
  CommentRecord,
  CommentsQuery,
} from '../../comments/domain/comment'
import type { PostDetail } from '../domain/post'
import {
  flushPromises,
  mountComponent,
} from '../../../shared/test/mountComponent'

const loadPostDetail = vi.fn()
const loadCommentsPage = vi.fn()
const createCommentForPost = vi.fn()
const updateCommentBody = vi.fn()
const deleteCommentById = vi.fn()
const recoverAuthSession = vi.fn()

vi.mock('../application/loadPostDetail', () => ({ loadPostDetail }))
vi.mock('../../comments/application/loadCommentsPage', () => ({
  loadCommentsPage,
}))
vi.mock('../../comments/application/mutateComment', () => ({
  createCommentForPost,
  updateCommentBody,
  deleteCommentById,
}))
vi.mock('../../auth/application/manageAuthSession', () => ({
  recoverAuthSession,
}))
const { default: PostDetailView } = await import('./PostDetailView.vue')

const session: AuthSession = {
  token: 'token',
  issuedAt: '2026-01-01T00:00:00.000Z',
  expiresAt: '2027-01-01T00:00:00.000Z',
  user: { id: '1', username: 'alice', email: 'alice@example.com', avatar: '' },
}
const post: PostDetail = {
  id: '1',
  title: 'Integrated detail',
  body: 'Post body',
  tags: ['vue'],
  createdAt: '2026-01-01T00:00:00.000Z',
  author: session.user,
}
const ownComment: CommentRecord = {
  id: '1',
  postId: '1',
  userId: '1',
  body: 'Owned comment',
  createdAt: '2026-02-01T00:00:00.000Z',
  author: session.user,
}
const foreignComment: CommentRecord = {
  id: '2',
  postId: '1',
  userId: '2',
  body: 'Foreign comment',
  createdAt: '2026-02-02T00:00:00.000Z',
  author: { id: '2', username: 'bob', email: '', avatar: '' },
}

function testRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<p>Home</p>' } },
      {
        path: '/login',
        name: 'login',
        component: { template: '<p>Login</p>' },
      },
      {
        path: '/posts/:postId',
        name: 'post-detail',
        component: { template: '<p>Detail</p>' },
      },
    ],
  })
}
const mounted: Array<() => void> = []
afterEach(() => mounted.splice(0).forEach((unmount) => unmount()))
beforeEach(() => {
  vi.clearAllMocks()
  recoverAuthSession.mockReturnValue(session)
  loadPostDetail.mockResolvedValue(post)
  loadCommentsPage.mockImplementation(async (query: CommentsQuery) => ({
    items:
      query.page === 2
        ? [{ ...foreignComment, id: '3', body: 'Loaded later' }]
        : [ownComment, foreignComment],
    page: query.page ?? 1,
    perPage: query.perPage ?? 5,
    totalItems: 6,
    totalPages: 2,
  }))
})

async function mountDetail() {
  const router = testRouter()
  await router.push('/posts/1')
  const wrapper = await mountComponent(PostDetailView, { plugins: [router] })
  mounted.push(wrapper.unmount)
  await flushPromises()
  return wrapper
}

describe('PostDetailView integration', () => {
  it('wires loading, ownership, manual pagination and comment mutations through real composables', async () => {
    let wasDeleted = false
    loadCommentsPage.mockImplementation(async (query: CommentsQuery) => ({
      items:
        query.page === 2
          ? [{ ...foreignComment, id: '3', body: 'Loaded later' }]
          : wasDeleted
            ? [foreignComment]
            : [ownComment, foreignComment],
      page: query.page ?? 1,
      perPage: query.perPage ?? 5,
      totalItems: wasDeleted ? 5 : 6,
      totalPages: 2,
    }))
    const created = { ...ownComment, id: '9', body: 'New comment' }
    createCommentForPost.mockResolvedValue(created)
    updateCommentBody.mockResolvedValue({
      ...ownComment,
      body: 'Edited comment',
    })
    deleteCommentById.mockImplementation(async () => {
      wasDeleted = true
    })
    const wrapper = await mountDetail()

    expect(wrapper.container.textContent).toContain('Integrated detail')
    expect(wrapper.container.textContent).toContain('Owned comment')
    expect(wrapper.container.textContent).toContain('Foreign comment')
    expect(
      wrapper.container.querySelectorAll('button[aria-label^="Edit comment"]'),
    ).toHaveLength(1)

    const loadMore = [...wrapper.container.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Load more comments',
    )!
    loadMore.click()
    await flushPromises()
    expect(loadCommentsPage).toHaveBeenCalledWith({
      postId: '1',
      page: 2,
      perPage: 5,
    })
    expect(wrapper.container.textContent).toContain('Loaded later')

    const composer = wrapper.container.querySelector<HTMLTextAreaElement>(
      'textarea[name="comment-body"]',
    )!
    composer.value = ' New comment '
    composer.dispatchEvent(new Event('input', { bubbles: true }))
    composer
      .closest('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    expect(createCommentForPost).toHaveBeenCalledWith({
      postId: '1',
      userId: '1',
      body: 'New comment',
    })
    expect(wrapper.container.textContent?.match(/New comment/g)).toHaveLength(1)

    wrapper.container
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Edit comment by alice"]',
      )!
      .click()
    await flushPromises()
    const editor =
      wrapper.container.querySelector<HTMLTextAreaElement>('#edit-comment-1')!
    editor.value = ' Edited comment '
    editor.dispatchEvent(new Event('input', { bubbles: true }))
    editor
      .closest('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    expect(updateCommentBody).toHaveBeenCalledWith({
      commentId: '1',
      body: 'Edited comment',
    })
    expect(wrapper.container.textContent).toContain('Edited comment')

    wrapper.container
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Delete comment by alice"]',
      )!
      .click()
    await flushPromises()
    wrapper.container
      .querySelector<HTMLButtonElement>('#confirm-delete-comment-1')!
      .click()
    await flushPromises()
    expect(deleteCommentById).toHaveBeenCalledWith('1')
    expect(wrapper.container.textContent).not.toContain('Edited comment')
    expect(wrapper.container.textContent?.match(/New comment/g)).toHaveLength(1)
    expect(document.activeElement?.id).toBe('comments-title')
  })

  it('announces an initial error and retries the post load', async () => {
    loadPostDetail
      .mockRejectedValueOnce(new Error('Post unavailable'))
      .mockResolvedValueOnce(post)
    const wrapper = await mountDetail()
    expect(
      wrapper.container.querySelector('[role="alert"]')?.textContent,
    ).toContain('Post unavailable')

    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Try again')!
      .click()
    await flushPromises()
    expect(loadPostDetail).toHaveBeenCalledTimes(2)
    expect(wrapper.container.textContent).toContain('Integrated detail')
  })
})
