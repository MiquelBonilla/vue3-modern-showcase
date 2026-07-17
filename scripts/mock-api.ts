import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { mockDatabaseSeed } from '../mock-api/seed.ts'

export type MockDatabaseAction = 'prepare' | 'reset'

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const defaultDatabasePath = resolve(projectRoot, 'mock-api/db.json')

const serializeSeed = () => `${JSON.stringify(mockDatabaseSeed, null, 2)}\n`

export async function prepareMockDatabase(
  action: MockDatabaseAction = 'prepare',
  databasePath = defaultDatabasePath,
): Promise<'created' | 'preserved' | 'reset'> {
  if (action === 'prepare') {
    try {
      await readFile(databasePath, 'utf8')
      return 'preserved'
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
        throw error
      }
    }
  }

  await mkdir(dirname(databasePath), { recursive: true })
  await writeFile(databasePath, serializeSeed(), { encoding: 'utf8', flag: 'w' })

  return action === 'reset' ? 'reset' : 'created'
}

async function run(): Promise<void> {
  const argument = process.argv[2]
  const action: MockDatabaseAction = argument === '--reset' ? 'reset' : 'prepare'

  if (argument && argument !== '--reset') {
    throw new Error(`Unknown argument: ${argument}. Use --reset or no argument.`)
  }

  const result = await prepareMockDatabase(action)
  const messages = {
    created: 'Created mock-api/db.json from the versioned demo seed.',
    preserved: 'Kept the existing mock-api/db.json.',
    reset: 'Reset mock-api/db.json from the versioned demo seed.',
  }

  console.log(messages[result])
}

const isDirectExecution = process.argv[1]
  ? resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false

if (isDirectExecution) {
  await run()
}
