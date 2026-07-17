import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestJson } from '../../../shared/lib/http'
import { searchPostsPage } from './postsApi'

vi.mock('../../../shared/lib/http', () => ({
  HttpError: class HttpError extends Error {},
  requestJson: vi.fn(),
}))

describe('searchPostsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('passes the optional abort signal to requestJson', async () => {
    const controller = new AbortController()
    vi.mocked(requestJson).mockResolvedValue({ data: [], items: 0, pages: 1 })

    await searchPostsPage('vue', 1, 6, { signal: controller.signal })

    expect(requestJson).toHaveBeenCalledOnce()
    expect(requestJson).toHaveBeenCalledWith(
      expect.stringContaining('/posts?'),
      { signal: controller.signal },
    )
  })
})
