import { describe, expect, it, vi } from 'vitest'

import { HttpError, requestJson } from '../../../shared/lib/http'
import { ApiContractError } from '../../../shared/lib/apiContract'
import { fetchUserByCredentials } from './authApi'

vi.mock('../../../shared/lib/http', async (importOriginal) => {
  const original =
    await importOriginal<typeof import('../../../shared/lib/http')>()
  return {
    ...original,
    requestJson: vi.fn(),
  }
})

describe('authApi', () => {
  it('sends credentials in a JSON POST body and returns the public profile', async () => {
    const publicProfile = {
      id: '3',
      name: 'carla',
      email: 'carla@example.com',
      avatar: '/carla.svg',
    }
    vi.mocked(requestJson).mockResolvedValue({
      ...publicProfile,
      password: 'must-not-cross-boundary',
    })

    await expect(
      fetchUserByCredentials({
        username: '  carla  ',
        password: 'carla123',
      }),
    ).resolves.toEqual(publicProfile)

    expect(requestJson).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'carla', password: 'carla123' }),
    })
  })

  it.each([
    [null, '', 'object'],
    [
      { name: 'alice', email: 'a@example.com', avatar: '/a.svg' },
      'id',
      'non-empty string or safe integer',
    ],
    [
      { id: '', name: 'alice', email: 'a@example.com', avatar: '/a.svg' },
      'id',
      'non-empty string or safe integer',
    ],
    [
      { id: 1, name: 42, email: 'a@example.com', avatar: '/a.svg' },
      'name',
      'string',
    ],
  ])(
    'rejects malformed successful login payloads',
    async (payload, path, expected) => {
      vi.mocked(requestJson).mockResolvedValue(payload)

      await expect(
        fetchUserByCredentials({ username: 'alice', password: 'alice123' }),
      ).rejects.toEqual(new ApiContractError('auth user', path, expected))
    },
  )

  it('normalizes an unauthorized response to an invalid login result', async () => {
    vi.mocked(requestJson).mockRejectedValue(
      new HttpError('Invalid credentials', { status: 401 }),
    )

    await expect(
      fetchUserByCredentials({
        username: 'alice',
        password: 'wrong',
      }),
    ).resolves.toBeNull()
  })

  it('preserves non-authentication HTTP failures', async () => {
    const error = new HttpError('API unavailable', { status: 500 })
    vi.mocked(requestJson).mockRejectedValue(error)

    await expect(
      fetchUserByCredentials({
        username: 'alice',
        password: 'alice123',
      }),
    ).rejects.toBe(error)
  })
})
