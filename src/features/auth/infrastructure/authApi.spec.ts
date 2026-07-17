import { describe, expect, it, vi } from 'vitest'

import { HttpError, requestJson } from '../../../shared/lib/http'
import { fetchUserByCredentials } from './authApi'

vi.mock('../../../shared/lib/http', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../../shared/lib/http')>()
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
    vi.mocked(requestJson).mockResolvedValue(publicProfile)

    await expect(fetchUserByCredentials({
      username: '  carla  ',
      password: 'carla123',
    })).resolves.toBe(publicProfile)

    expect(requestJson).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'carla', password: 'carla123' }),
    })
  })

  it('normalizes an unauthorized response to an invalid login result', async () => {
    vi.mocked(requestJson).mockRejectedValue(new HttpError('Invalid credentials', { status: 401 }))

    await expect(fetchUserByCredentials({
      username: 'alice',
      password: 'wrong',
    })).resolves.toBeNull()
  })

  it('preserves non-authentication HTTP failures', async () => {
    const error = new HttpError('API unavailable', { status: 500 })
    vi.mocked(requestJson).mockRejectedValue(error)

    await expect(fetchUserByCredentials({
      username: 'alice',
      password: 'alice123',
    })).rejects.toBe(error)
  })
})
