import { mkdtemp, rm } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createMockApiServer } from './mock-api-server.ts'

let databaseDirectory = ''
let apiBaseUrl = ''
let server: Awaited<ReturnType<typeof createMockApiServer>>

beforeEach(async () => {
  databaseDirectory = await mkdtemp(join(tmpdir(), 'vue-showcase-auth-api-'))
  server = await createMockApiServer(join(databaseDirectory, 'db.json'))
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => resolve())
  })
  const address = server.address() as AddressInfo
  apiBaseUrl = `http://127.0.0.1:${address.port}`
})

afterEach(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve())
  })
  await rm(databaseDirectory, { recursive: true, force: true })
})

describe('mock authentication API', () => {
  it('returns only the public profile for valid credentials', async () => {
    const response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: ' alice ', password: 'alice123' }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      id: '1',
      name: 'alice',
      email: 'alice@example.com',
      avatar: 'https://api.dicebear.com/9.x/thumbs/svg?seed=alice',
    })
  })

  it('returns the same generic error for an unknown user or wrong password', async () => {
    for (const body of [
      { username: 'missing', password: 'anything' },
      { username: 'alice', password: 'wrong' },
    ]) {
      const response = await fetch(`${apiBaseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      expect(response.status).toBe(401)
      await expect(response.json()).resolves.toEqual({ error: 'Invalid username or password.' })
    }
  })

  it('rejects malformed login bodies', async () => {
    const response = await fetch(`${apiBaseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'alice' }),
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'A valid username and password are required.',
    })
  })

  it('never exposes credentials in user collection or detail responses', async () => {
    const usersResponse = await fetch(`${apiBaseUrl}/users`)
    const userResponse = await fetch(`${apiBaseUrl}/users/1`)
    const users = await usersResponse.json() as Record<string, unknown>[]
    const user = await userResponse.json() as Record<string, unknown>

    expect(usersResponse.status).toBe(200)
    expect(userResponse.status).toBe(200)
    expect(users).toHaveLength(4)
    expect(users.every((candidate) => !('password' in candidate))).toBe(true)
    expect(user).not.toHaveProperty('password')
  })

  it('keeps user filters and pagination delegated to json-server', async () => {
    const filteredResponse = await fetch(`${apiBaseUrl}/users?name=alice`)
    const paginatedResponse = await fetch(`${apiBaseUrl}/users?_page=2&_per_page=2`)
    const filteredUsers = await filteredResponse.json() as Record<string, unknown>[]
    const paginatedUsers = await paginatedResponse.json() as {
      data: Record<string, unknown>[]
      items: number
    }

    expect(filteredResponse.status).toBe(200)
    expect(filteredUsers).toHaveLength(1)
    expect(filteredUsers[0]).toMatchObject({ id: '1', name: 'alice' })
    expect(filteredUsers[0]).not.toHaveProperty('password')
    expect(paginatedResponse.status).toBe(200)
    expect(paginatedUsers.items).toBe(4)
    expect(paginatedUsers.data).toHaveLength(2)
    expect(paginatedUsers.data.every((user) => !('password' in user))).toBe(true)
  })

  it.each([
    ['POST', '/users'],
    ['PATCH', '/users/1'],
  ])('rejects %s mutations without persisting credentials', async (method, path) => {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'intruder', password: 'should-not-persist' }),
    })
    const usersAfterMutation = await fetch(`${apiBaseUrl}/users`).then((result) => result.json()) as Record<string, unknown>[]

    expect(response.status).toBe(405)
    expect(response.headers.get('allow')).toBe('GET, HEAD, OPTIONS')
    await expect(response.json()).resolves.toEqual({ error: 'The users resource is read-only.' })
    expect(usersAfterMutation).toHaveLength(4)
    expect(usersAfterMutation.every((user) => !('password' in user))).toBe(true)
    expect(usersAfterMutation.find((user) => user.id === '1')).toMatchObject({ name: 'alice' })
  })

  it('keeps json-server CRUD available for application resources', async () => {
    const createResponse = await fetch(`${apiBaseUrl}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 1, title: 'Created in contract test', body: 'Body', tags: [] }),
    })
    const createdPost = await createResponse.json() as { id: string }
    const readResponse = await fetch(`${apiBaseUrl}/posts/${createdPost.id}`)

    expect(createResponse.status).toBe(201)
    expect(readResponse.status).toBe(200)
    await expect(readResponse.json()).resolves.toMatchObject({ title: 'Created in contract test' })
  })
})
