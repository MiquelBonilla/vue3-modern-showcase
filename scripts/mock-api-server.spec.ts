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
    server.close((error) => (error ? reject(error) : resolve()))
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
      await expect(response.json()).resolves.toEqual({
        error: 'Invalid username or password.',
      })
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
    const users = (await usersResponse.json()) as Record<string, unknown>[]
    const user = (await userResponse.json()) as Record<string, unknown>

    expect(usersResponse.status).toBe(200)
    expect(userResponse.status).toBe(200)
    expect(users).toHaveLength(4)
    expect(users.every((candidate) => !('password' in candidate))).toBe(true)
    expect(user).not.toHaveProperty('password')
  })

  it('keeps user filters and pagination delegated to json-server', async () => {
    const filteredResponse = await fetch(`${apiBaseUrl}/users?name=alice`)
    const paginatedResponse = await fetch(
      `${apiBaseUrl}/users?_page=2&_per_page=2`,
    )
    const filteredUsers = (await filteredResponse.json()) as Record<
      string,
      unknown
    >[]
    const paginatedUsers = (await paginatedResponse.json()) as {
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
    expect(paginatedUsers.data.every((user) => !('password' in user))).toBe(
      true,
    )
  })

  it.each([
    ['POST', '/users'],
    ['PATCH', '/users/1'],
  ])(
    'rejects %s mutations without persisting credentials',
    async (method, path) => {
      const response = await fetch(`${apiBaseUrl}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'intruder',
          password: 'should-not-persist',
        }),
      })
      const usersAfterMutation = (await fetch(`${apiBaseUrl}/users`).then(
        (result) => result.json(),
      )) as Record<string, unknown>[]

      expect(response.status).toBe(405)
      expect(response.headers.get('allow')).toBe('GET, HEAD, OPTIONS')
      await expect(response.json()).resolves.toEqual({
        error: 'The users resource is read-only.',
      })
      expect(usersAfterMutation).toHaveLength(4)
      expect(usersAfterMutation.every((user) => !('password' in user))).toBe(
        true,
      )
      expect(usersAfterMutation.find((user) => user.id === '1')).toMatchObject({
        name: 'alice',
      })
    },
  )

  it('keeps json-server CRUD available for application resources', async () => {
    const createResponse = await fetch(`${apiBaseUrl}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: 1,
        title: 'Created in contract test',
        body: 'Body',
        tags: [],
      }),
    })
    const createdPost = (await createResponse.json()) as { id: string }
    const readResponse = await fetch(`${apiBaseUrl}/posts/${createdPost.id}`)

    expect(createResponse.status).toBe(201)
    expect(readResponse.status).toBe(200)
    await expect(readResponse.json()).resolves.toMatchObject({
      title: 'Created in contract test',
    })
  })

  it('supports paginated full-text post search with json-server metadata', async () => {
    const where = encodeURIComponent(
      JSON.stringify({
        or: [
          { title: { contains: 'Angular' } },
          { body: { contains: 'Angular' } },
        ],
      }),
    )
    const response = await fetch(
      `${apiBaseUrl}/posts?_where=${where}&_page=1&_per_page=2`,
    )
    const page = (await response.json()) as {
      first: number
      items: number
      data: Array<{ id: string; title: string; body: string }>
    }

    expect(response.status).toBe(200)
    expect(page.first).toBe(1)
    expect(page.items).toBeGreaterThan(0)
    expect(page.data.length).toBeLessThanOrEqual(2)
    expect(
      page.data.every((post) =>
        `${post.title} ${post.body}`.toLowerCase().includes('angular'),
      ),
    ).toBe(true)
  })

  it('filters and paginates comments by post relation', async () => {
    const response = await fetch(
      `${apiBaseUrl}/comments?postId=1&_sort=-createdAt&_page=1&_per_page=2`,
    )
    const page = (await response.json()) as {
      first: number
      items: number
      data: Array<{ postId: string }>
    }

    expect(response.status).toBe(200)
    expect(page.first).toBe(1)
    expect(page.items).toBeGreaterThan(0)
    expect(page.data.length).toBeLessThanOrEqual(2)
    expect(page.data.every((comment) => String(comment.postId) === '1')).toBe(
      true,
    )
  })

  it('persists the complete create, patch and delete lifecycle for comments', async () => {
    const createResponse = await fetch(`${apiBaseUrl}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postId: '1',
        userId: '1',
        body: 'Created comment',
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
    })
    const created = (await createResponse.json()) as { id: string }
    const patchResponse = await fetch(`${apiBaseUrl}/comments/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: 'Updated comment' }),
    })
    const patched = (await patchResponse.json()) as { id: string; body: string }
    const deleteResponse = await fetch(`${apiBaseUrl}/comments/${created.id}`, {
      method: 'DELETE',
    })
    const readAfterDelete = await fetch(`${apiBaseUrl}/comments/${created.id}`)

    expect(createResponse.status).toBe(201)
    expect(patchResponse.status).toBe(200)
    expect(patched).toMatchObject({ id: created.id, body: 'Updated comment' })
    expect(deleteResponse.status).toBe(200)
    expect(readAfterDelete.status).toBe(404)
  })
})
