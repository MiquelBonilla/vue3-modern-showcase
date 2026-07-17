import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { mockDatabaseSeed } from '../mock-api/seed.ts'
import { prepareMockDatabase } from './mock-api.ts'

const temporaryDirectories: string[] = []

async function createTemporaryDatabasePath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'vue-showcase-mock-api-'))
  temporaryDirectories.push(directory)
  return join(directory, 'nested', 'db.json')
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('prepareMockDatabase', () => {
  it('creates a missing database from the canonical seed', async () => {
    const databasePath = await createTemporaryDatabasePath()

    await expect(prepareMockDatabase('prepare', databasePath)).resolves.toBe(
      'created',
    )

    const database = JSON.parse(await readFile(databasePath, 'utf8'))
    expect(database).toEqual(mockDatabaseSeed)
    expect(database.users).toHaveLength(4)
    expect(
      database.users.every(
        (user: Record<string, unknown>) => !('password' in user),
      ),
    ).toBe(true)
    expect(database.posts).toHaveLength(40)
    expect(database.comments).toHaveLength(200)
  })

  it('preserves an existing database', async () => {
    const databasePath = await createTemporaryDatabasePath()
    await prepareMockDatabase('prepare', databasePath)
    const localState = '{"localMutation":true}\n'
    await writeFile(databasePath, localState, 'utf8')

    await expect(prepareMockDatabase('prepare', databasePath)).resolves.toBe(
      'preserved',
    )
    await expect(readFile(databasePath, 'utf8')).resolves.toBe(localState)
  })

  it('resets an existing database only when explicitly requested', async () => {
    const databasePath = await createTemporaryDatabasePath()
    await prepareMockDatabase('prepare', databasePath)
    await writeFile(databasePath, '{"localMutation":true}\n', 'utf8')

    await expect(prepareMockDatabase('reset', databasePath)).resolves.toBe(
      'reset',
    )

    const database = JSON.parse(await readFile(databasePath, 'utf8'))
    expect(database).toEqual(mockDatabaseSeed)
  })

  it('removes legacy passwords while preserving the remaining local database', async () => {
    const databasePath = await createTemporaryDatabasePath()
    const legacyDatabase = {
      users: [
        {
          id: '1',
          name: 'alice',
          password: 'alice123',
          email: 'changed@example.com',
        },
      ],
      posts: [{ id: 'local-post' }],
      comments: [],
    }
    await prepareMockDatabase('prepare', databasePath)
    await writeFile(databasePath, JSON.stringify(legacyDatabase), 'utf8')

    await expect(prepareMockDatabase('prepare', databasePath)).resolves.toBe(
      'sanitized',
    )

    const database = JSON.parse(await readFile(databasePath, 'utf8'))
    expect(database).toEqual({
      users: [{ id: '1', name: 'alice', email: 'changed@example.com' }],
      posts: [{ id: 'local-post' }],
      comments: [],
    })
  })
})
