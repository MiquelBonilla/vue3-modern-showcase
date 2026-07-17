import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestJson } from './http'
import { resolveUsersDirectory } from './usersApi'

vi.mock('./http', () => ({
  requestJson: vi.fn(),
}))

describe('resolveUsersDirectory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses the provided abort signal while fetching users', async () => {
    const controller = new AbortController()
    vi.mocked(requestJson).mockResolvedValue([])

    await resolveUsersDirectory([1], { signal: controller.signal })

    expect(requestJson).toHaveBeenCalledWith('/users', { signal: controller.signal })
  })

  it('does not fetch users for an empty identifier collection', async () => {
    await expect(resolveUsersDirectory([], { signal: new AbortController().signal })).resolves.toEqual(new Map())
    expect(requestJson).not.toHaveBeenCalled()
  })
})
