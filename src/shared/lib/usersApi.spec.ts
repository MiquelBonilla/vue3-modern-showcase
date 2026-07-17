import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestJson } from './http'
import { ApiContractError } from './apiContract'
import { fetchUsersCollection, resolveUsersDirectory } from './usersApi'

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

    expect(requestJson).toHaveBeenCalledWith('/users', {
      signal: controller.signal,
    })
  })

  it('does not fetch users for an empty identifier collection', async () => {
    await expect(
      resolveUsersDirectory([], { signal: new AbortController().signal }),
    ).resolves.toEqual(new Map())
    expect(requestJson).not.toHaveBeenCalled()
  })

  it('sanitizes users before filtering the requested directory', async () => {
    vi.mocked(requestJson).mockResolvedValue([
      {
        id: 1,
        name: 'alice',
        email: 'alice@example.com',
        avatar: '/a.svg',
        password: 'hidden',
      },
      { id: 2, name: 'bob', email: 'bob@example.com', avatar: '/b.svg' },
    ])

    await expect(resolveUsersDirectory([1])).resolves.toEqual(
      new Map([
        [
          '1',
          {
            id: '1',
            username: 'alice',
            email: 'alice@example.com',
            avatar: '/a.svg',
          },
        ],
      ]),
    )
  })

  it.each([
    [{}, '', 'array'],
    [[null], '[0]', 'object'],
    [
      [{ id: 1, name: 'alice', email: 'a@example.com' }],
      '[0].avatar',
      'string',
    ],
    [
      [{ id: 1.5, name: 'alice', email: 'a@example.com', avatar: '/a.svg' }],
      '[0].id',
      'non-empty string or safe integer',
    ],
  ])('rejects malformed user collections', async (payload, path, expected) => {
    vi.mocked(requestJson).mockResolvedValue(payload)
    await expect(fetchUsersCollection()).rejects.toEqual(
      new ApiContractError('users collection', path, expected),
    )
  })
})
