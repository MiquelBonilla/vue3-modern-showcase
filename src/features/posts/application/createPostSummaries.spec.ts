import { beforeEach, describe, expect, it, vi } from 'vitest'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'
import type { ApiPost } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

vi.mock('../../../shared/lib/usersApi', () => ({
  resolveUsersDirectory: vi.fn(),
}))

const post: ApiPost = {
  id: 1,
  userId: 3,
  title: 'Vue',
  body: 'Body',
  tags: [],
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('createPostSummaries', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(resolveUsersDirectory).mockResolvedValue(new Map())
  })

  it('passes its optional signal to author resolution', async () => {
    const controller = new AbortController()

    await createPostSummaries([post], { signal: controller.signal })

    expect(resolveUsersDirectory).toHaveBeenCalledWith([3], {
      signal: controller.signal,
    })
  })

  it('keeps the existing caller contract when options are omitted', async () => {
    await createPostSummaries([post])

    expect(resolveUsersDirectory).toHaveBeenCalledWith([3], {})
  })
})
