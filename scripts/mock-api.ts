import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { mockDatabaseSeed } from '../mock-api/seed.ts'

export type MockDatabaseAction = 'prepare' | 'reset'
export type MockDatabaseResult = 'created' | 'preserved' | 'reset' | 'sanitized'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultDatabasePath = resolve(projectRoot, 'mock-api/db.json')

const serializeSeed = () => `${JSON.stringify(mockDatabaseSeed, null, 2)}\n`

function removeLegacyCredentials(database: unknown): boolean {
  if (
    typeof database !== 'object' ||
    database === null ||
    !('users' in database)
  ) {
    return false
  }

  const users = (database as { users?: unknown }).users

  if (!Array.isArray(users)) {
    return false
  }

  let changed = false

  for (const user of users) {
    if (typeof user === 'object' && user !== null && 'password' in user) {
      delete (user as { password?: unknown }).password
      changed = true
    }
  }

  return changed
}

export async function prepareMockDatabase(
  action: MockDatabaseAction = 'prepare',
  databasePath = defaultDatabasePath,
): Promise<MockDatabaseResult> {
  if (action === 'prepare') {
    try {
      const currentContent = await readFile(databasePath, 'utf8')
      const currentDatabase: unknown = JSON.parse(currentContent)

      if (removeLegacyCredentials(currentDatabase)) {
        await writeFile(
          databasePath,
          `${JSON.stringify(currentDatabase, null, 2)}\n`,
          'utf8',
        )
        return 'sanitized'
      }

      return 'preserved'
    } catch (error) {
      if (!(
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      )) {
        throw error
      }
    }
  }

  await mkdir(dirname(databasePath), { recursive: true })
  await writeFile(databasePath, serializeSeed(), {
    encoding: 'utf8',
    flag: 'w',
  })

  return action === 'reset' ? 'reset' : 'created'
}

async function run(): Promise<void> {
  const argument = process.argv[2]
  const action: MockDatabaseAction =
    argument === '--reset' ? 'reset' : 'prepare'

  if (argument && argument !== '--reset') {
    throw new Error(
      `Unknown argument: ${argument}. Use --reset or no argument.`,
    )
  }

  const result = await prepareMockDatabase(action)
  const messages = {
    created: 'Created mock-api/db.json from the versioned demo seed.',
    preserved: 'Kept the existing mock-api/db.json.',
    reset: 'Reset mock-api/db.json from the versioned demo seed.',
    sanitized:
      'Removed legacy demo passwords from mock-api/db.json and kept the remaining local data.',
  }

  console.log(messages[result])
}

const isDirectExecution = process.argv[1]
  ? resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false

if (isDirectExecution) {
  await run()
}
