import { describe, expect, it, vi } from 'vitest'
import type { PostDetail } from '../../domain/post'
import { usePostDetail } from './usePostDetail'

const post: PostDetail = {
  id: '2',
  title: 'Current',
  body: 'Body',
  author: null,
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('usePostDetail', () => {
  it('exposes load errors and supports a successful retry', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Post unavailable'))
      .mockResolvedValueOnce(post)
    const detail = usePostDetail(load)

    expect(await detail.load('2')).toBe(false)
    expect(detail.errorMessage.value).toBe('Post unavailable')
    expect(detail.isLoading.value).toBe(false)

    expect(await detail.load('2')).toBe(true)
    expect(detail.post.value).toEqual(post)
    expect(detail.errorMessage.value).toBe('')
  })

  it('ignores a response from an obsolete route', async () => {
    const first = deferred<PostDetail | null>()
    const load = vi
      .fn()
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce(post)
    const detail = usePostDetail(load)
    const obsoleteLoad = detail.load('1')

    await detail.load('2')
    first.resolve({ ...post, id: '1', title: 'Obsolete' })

    expect(await obsoleteLoad).toBe(false)
    expect(detail.post.value?.id).toBe('2')
  })
})
