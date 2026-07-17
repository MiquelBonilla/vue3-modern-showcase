import { describe, expect, it, vi } from 'vitest'
import type { CommentsPage } from '../../domain/comment'
import { useCommentsPagination } from './useCommentsPagination'

function page(number: number, totalPages = 3): CommentsPage {
  return { items: [], page: number, perPage: 5, totalItems: 12, totalPages }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

describe('useCommentsPagination', () => {
  it('keeps the requested page for retry and enforces page boundaries', async () => {
    const loadPage = vi.fn()
      .mockRejectedValueOnce(new Error('Comments unavailable'))
      .mockResolvedValueOnce(page(2))
    const beforeChange = vi.fn()
    const pagination = useCommentsPagination({
      loadPage,
      recoverSession: () => null,
      onActiveUserChange: vi.fn(),
      isMutationBlocked: () => false,
      onBeforePageChange: beforeChange,
    })

    await pagination.load('post-1', 2)
    expect(pagination.targetPage.value).toBe(2)
    expect(pagination.errorMessage.value).toBe('Comments unavailable')
    await pagination.retry('post-1')
    expect(loadPage).toHaveBeenLastCalledWith({ postId: 'post-1', page: 2, perPage: 5 })

    pagination.page.value = 1
    pagination.previous('post-1')
    expect(beforeChange).not.toHaveBeenCalled()
    pagination.page.value = 3
    pagination.totalPages.value = 3
    pagination.next('post-1')
    expect(beforeChange).not.toHaveBeenCalled()
  })

  it('ignores an obsolete page response after reset', async () => {
    const pending = deferred<CommentsPage>()
    const pagination = useCommentsPagination({
      loadPage: () => pending.promise,
      recoverSession: () => null,
      onActiveUserChange: vi.fn(),
      isMutationBlocked: () => false,
      onBeforePageChange: vi.fn(),
    })
    const request = pagination.load('post-1', 3)
    pagination.reset()
    pending.resolve(page(3))

    expect(await request).toBe(false)
    expect(pagination.page.value).toBe(1)
    expect(pagination.totalItems.value).toBe(0)
  })
})
