import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PostSummary } from '../domain/post'
import type { ApiPost } from '../infrastructure/postsApi'
import { searchPostsPage } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'
import { searchPosts } from './searchPosts'

vi.mock('../infrastructure/postsApi', () => ({
  searchPostsPage: vi.fn(),
}))

vi.mock('./createPostSummaries', () => ({
  createPostSummaries: vi.fn(),
}))

const apiPost: ApiPost = {
  id: 7,
  userId: 2,
  title: 'Remote result',
  body: 'Remote body',
  tags: ['vue'],
  createdAt: '2026-01-07T00:00:00.000Z',
}

const postSummary: PostSummary = {
  id: '7',
  title: 'Remote result',
  excerpt: 'Remote body',
  author: null,
  tags: ['vue'],
  createdAt: '2026-01-07T00:00:00.000Z',
}

describe('searchPosts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and transforms only the requested remote page', async () => {
    vi.mocked(searchPostsPage).mockResolvedValue({
      items: [apiPost],
      totalItems: 13,
      totalPages: 3,
    })
    vi.mocked(createPostSummaries).mockResolvedValue([postSummary])

    const result = await searchPosts('  vue  ', 2, 6)

    expect(searchPostsPage).toHaveBeenCalledOnce()
    expect(searchPostsPage).toHaveBeenCalledWith('  vue  ', 2, 6, {})
    expect(createPostSummaries).toHaveBeenCalledOnce()
    expect(createPostSummaries).toHaveBeenCalledWith([apiPost], {})
    expect(result).toEqual({
      items: [postSummary],
      page: 2,
      perPage: 6,
      totalItems: 13,
      totalPages: 3,
    })
  })

  it('preserves empty-page metadata without requesting another page', async () => {
    vi.mocked(searchPostsPage).mockResolvedValue({
      items: [],
      totalItems: 7,
      totalPages: 2,
    })
    vi.mocked(createPostSummaries).mockResolvedValue([])

    await expect(searchPosts('missing here', 2, 6)).resolves.toEqual({
      items: [],
      page: 2,
      perPage: 6,
      totalItems: 7,
      totalPages: 2,
    })
    expect(searchPostsPage).toHaveBeenCalledOnce()
  })

  it('forwards the same abort signal through posts and author resolution', async () => {
    const controller = new AbortController()
    vi.mocked(searchPostsPage).mockResolvedValue({
      items: [apiPost],
      totalItems: 1,
      totalPages: 1,
    })
    vi.mocked(createPostSummaries).mockResolvedValue([postSummary])

    await searchPosts('vue', 1, 6, { signal: controller.signal })

    expect(searchPostsPage).toHaveBeenCalledWith('vue', 1, 6, {
      signal: controller.signal,
    })
    expect(createPostSummaries).toHaveBeenCalledWith([apiPost], {
      signal: controller.signal,
    })
  })
})
