import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiContractError } from '../../../shared/lib/apiContract'
import { HttpError, requestJson } from '../../../shared/lib/http'
import {
  fetchAllPosts,
  fetchPostById,
  fetchPostsCollection,
  searchPostsPage,
} from './postsApi'

vi.mock('../../../shared/lib/http', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../../../shared/lib/http')>()
  return { ...original, requestJson: vi.fn() }
})

const post = {
  id: 1,
  userId: '2',
  title: 'Runtime contracts',
  body: 'Validate at the edge.',
  tags: ['vue'],
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('postsApi', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sanitizes post pages, applies metadata fallbacks and passes the abort signal', async () => {
    const controller = new AbortController()
    vi.mocked(requestJson).mockResolvedValue({
      data: [{ ...post, extra: true }],
      ignored: true,
    })

    await expect(
      searchPostsPage('vue', 1, 6, { signal: controller.signal }),
    ).resolves.toEqual({
      items: [post],
      totalItems: 1,
      totalPages: 1,
    })
    expect(requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/posts?'),
      { signal: controller.signal },
    )
  })

  it('validates every element before returning a plain collection', async () => {
    vi.mocked(requestJson).mockResolvedValue([
      post,
      { ...post, id: 2, tags: ['vue', 3] },
    ])
    await expect(fetchAllPosts()).rejects.toEqual(
      new ApiContractError('posts collection', '[1].tags[1]', 'string'),
    )
  })

  it.each([
    [{ items: 0 }, 'data', 'array'],
    [{ data: [null] }, 'data[0]', 'object'],
    [{ data: [{ ...post, title: 1 }] }, 'data[0].title', 'string'],
    [{ data: [{ ...post, tags: 'vue' }] }, 'data[0].tags', 'array'],
    [{ data: [], items: '0' }, 'items', 'non-negative integer'],
    [{ data: [], pages: -1 }, 'pages', 'non-negative integer'],
  ])('rejects malformed post pages', async (payload, path, expected) => {
    vi.mocked(requestJson).mockResolvedValue(payload)
    await expect(fetchPostsCollection()).rejects.toEqual(
      new ApiContractError('posts page', path, expected),
    )
  })

  it('sanitizes a post detail and preserves 404 semantics', async () => {
    vi.mocked(requestJson).mockResolvedValueOnce({
      ...post,
      password: 'unexpected',
    })
    await expect(fetchPostById('1')).resolves.toEqual(post)

    vi.mocked(requestJson).mockRejectedValueOnce(
      new HttpError('Not found', { status: 404 }),
    )
    await expect(fetchPostById('missing')).resolves.toBeNull()
  })

  it('does not convert a malformed successful detail into not found', async () => {
    vi.mocked(requestJson).mockResolvedValue({ ...post, id: null })
    await expect(fetchPostById('1')).rejects.toBeInstanceOf(ApiContractError)
  })
})
