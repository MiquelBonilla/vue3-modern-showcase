import { describe, expect, it, vi } from 'vitest'
import type { CommentRecord, CommentsPage } from '../../domain/comment'
import { useInfiniteComments } from './useInfiniteComments'

function comment(
  id: string,
  createdAt = `2026-01-${id.padStart(2, '0')}T00:00:00.000Z`,
): CommentRecord {
  return {
    id,
    postId: 'post-1',
    userId: '7',
    body: `Comment ${id}`,
    author: null,
    createdAt,
  }
}

function page(
  number: number,
  items: CommentRecord[],
  totalItems = 12,
): CommentsPage {
  return {
    items,
    page: number,
    perPage: 5,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / 5)),
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

function setup(
  loadPage: (query: {
    postId: string
    page?: number
    perPage?: number
  }) => Promise<CommentsPage>,
  isMutationBlocked = () => false,
) {
  return useInfiniteComments({
    loadPage,
    recoverSession: () => null,
    onActiveUserChange: vi.fn(),
    isMutationBlocked,
  })
}

describe('useInfiniteComments', () => {
  it('accumulates pages, deduplicates comments and stops at the end', async () => {
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1'), comment('2')], 6))
      .mockResolvedValueOnce(page(2, [comment('2'), comment('3')], 6))
    const comments = setup(loadPage)

    await comments.loadInitial('post-1')
    await comments.loadMore('post-1')
    await comments.loadMore('post-1')

    expect(comments.comments.value.map(({ id }) => id)).toEqual(['1', '2', '3'])
    expect(loadPage).toHaveBeenCalledTimes(2)
    expect(comments.hasMore.value).toBe(false)
  })

  it('keeps loaded comments on an incremental error and retries the failed page', async () => {
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1')], 6))
      .mockRejectedValueOnce(new Error('More unavailable'))
      .mockResolvedValueOnce(page(2, [comment('6')], 6))
    const comments = setup(loadPage)

    await comments.loadInitial('post-1')
    await comments.loadMore('post-1')
    expect(comments.comments.value).toHaveLength(1)
    expect(comments.loadMoreError.value).toBe('More unavailable')
    await comments.retry('post-1')

    expect(loadPage).toHaveBeenLastCalledWith({
      postId: 'post-1',
      page: 2,
      perPage: 5,
    })
    expect(comments.comments.value.map(({ id }) => id)).toEqual(['1', '6'])
  })

  it('ignores obsolete responses after reset and blocks overlapping loads', async () => {
    const pending = deferred<CommentsPage>()
    const loadPage = vi.fn(() => pending.promise)
    const comments = setup(loadPage)
    const first = comments.loadInitial('post-1')
    const overlapping = await comments.loadInitial('post-1')
    comments.reset()
    pending.resolve(page(1, [comment('1')]))

    expect(overlapping).toBe(false)
    expect(await first).toBe(false)
    expect(loadPage).toHaveBeenCalledTimes(1)
    expect(comments.comments.value).toEqual([])
    expect(comments.hasMore.value).toBe(false)
  })

  it('has no next page before initial success and refuses loads during a mutation', async () => {
    let mutationBlocked = true
    const loadPage = vi.fn().mockResolvedValue(page(1, [comment('1')], 6))
    const comments = setup(loadPage, () => mutationBlocked)

    expect(comments.hasMore.value).toBe(false)
    expect(await comments.loadInitial('post-1')).toBe(false)
    expect(loadPage).not.toHaveBeenCalled()

    mutationBlocked = false
    await comments.loadInitial('post-1')
    expect(comments.hasMore.value).toBe(true)
    comments.reset()
    expect(comments.hasMore.value).toBe(false)
  })

  it('does not expose more pages when the initial request fails', async () => {
    const comments = setup(
      vi.fn().mockRejectedValue(new Error('Initial unavailable')),
    )

    await comments.loadInitial('post-1')

    expect(comments.initialError.value).toBe('Initial unavailable')
    expect(comments.hasMore.value).toBe(false)
  })

  it('inserts created comments once and replaces updated comments', async () => {
    const comments = setup(async () => page(1, [comment('1'), comment('2')], 2))
    await comments.loadInitial('post-1')
    const created = comment('3', '2026-01-03T00:00:00.000Z')
    comments.addCreatedComment(created)
    comments.addCreatedComment(created)
    comments.replaceComment({ ...comment('2'), body: 'Changed' })

    expect(comments.totalItems.value).toBe(3)
    expect(comments.comments.value.map(({ id }) => id)).toEqual(['1', '2', '3'])
    expect(comments.comments.value[1]?.body).toBe('Changed')
  })

  it('deduplicates a created comment when it later arrives in a remote page', async () => {
    const created = comment('7')
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1')], 6))
      .mockResolvedValueOnce(page(2, [created], 7))
    const comments = setup(loadPage)
    await comments.loadInitial('post-1')
    comments.addCreatedComment(created)

    await comments.loadMore('post-1')

    expect(
      comments.comments.value.filter(({ id }) => id === created.id),
    ).toHaveLength(1)
    expect(comments.totalItems.value).toBe(7)
  })

  it('resynchronizes every previously loaded offset page after deletion', async () => {
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1'), comment('2')], 12))
      .mockResolvedValueOnce(page(2, [comment('6'), comment('7')], 12))
      .mockResolvedValueOnce(page(1, [comment('2'), comment('3')], 11))
      .mockResolvedValueOnce(page(2, [comment('7'), comment('8')], 11))
    const comments = setup(loadPage)
    await comments.loadInitial('post-1')
    await comments.loadMore('post-1')

    await comments.removeAndResync('post-1', '1')

    expect(loadPage).toHaveBeenLastCalledWith({
      postId: 'post-1',
      page: 2,
      perPage: 5,
    })
    expect(comments.comments.value.map(({ id }) => id)).toEqual([
      '2',
      '3',
      '7',
      '8',
    ])
    expect(comments.totalItems.value).toBe(11)
  })

  it('preserves a newly created trailing comment while resynchronizing loaded pages', async () => {
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1')], 6))
      .mockResolvedValueOnce(page(1, [comment('2')], 6))
    const comments = setup(loadPage)
    await comments.loadInitial('post-1')
    comments.addCreatedComment(comment('7'))

    await comments.removeAndResync('post-1', '1')

    expect(comments.comments.value.map(({ id }) => id)).toEqual(['2', '7'])
  })

  it('retries a failed deletion resynchronization without losing visible comments', async () => {
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1'), comment('2')], 6))
      .mockRejectedValueOnce(new Error('Resync unavailable'))
      .mockResolvedValueOnce(page(1, [comment('2'), comment('3')], 5))
    const comments = setup(loadPage)
    await comments.loadInitial('post-1')

    expect(await comments.removeAndResync('post-1', '1')).toBe(false)
    expect(comments.comments.value.map(({ id }) => id)).toEqual(['2'])
    expect(comments.loadMoreError.value).toBe('Resync unavailable')
    expect(await comments.retry('post-1')).toBe(true)
    expect(comments.comments.value.map(({ id }) => id)).toEqual(['2', '3'])
  })

  it('discards a pending resynchronization after reset for a route change', async () => {
    const pending = deferred<CommentsPage>()
    const loadPage = vi
      .fn()
      .mockResolvedValueOnce(page(1, [comment('1'), comment('2')], 6))
      .mockImplementationOnce(() => pending.promise)
    const comments = setup(loadPage)
    await comments.loadInitial('post-1')
    const resync = comments.removeAndResync('post-1', '1')

    comments.reset()
    pending.resolve(page(1, [comment('2'), comment('3')], 5))

    expect(await resync).toBe(false)
    expect(comments.comments.value).toEqual([])
    expect(comments.totalItems.value).toBe(0)
    expect(comments.hasMore.value).toBe(false)
  })
})
