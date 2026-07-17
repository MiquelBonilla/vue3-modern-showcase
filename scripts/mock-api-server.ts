import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'

import {
  demoCredentials,
  type DemoCredential,
  type MockDatabase,
  type MockUser,
} from '../mock-api/seed.ts'
import { prepareMockDatabase } from './mock-api.ts'

// json-server 1.0.0-beta.15 only exposes its CLI publicly. These imports mirror
// that CLI and deliberately isolate the beta-specific coupling in this file.
import { NormalizedAdapter } from 'json-server/lib/adapters/normalized-adapter.js'
import { Observer } from 'json-server/lib/adapters/observer.js'
import { createApp } from 'json-server/lib/app.js'

const MAX_LOGIN_BODY_BYTES = 16 * 1024

interface LoginBody {
  username: string
  password: string
}

interface JsonServerApp {
  attach: (request: IncomingMessage, response: ServerResponse) => void
}

function sendJson(
  response: ServerResponse,
  status: number,
  body: object,
): void {
  response.statusCode = status
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(body))
}

function isLoginBody(value: unknown): value is LoginBody {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const body = value as Partial<LoginBody>
  return typeof body.username === 'string' && typeof body.password === 'string'
}

async function readLoginBody(
  request: IncomingMessage,
): Promise<LoginBody | null> {
  const chunks: Buffer[] = []
  let receivedBytes = 0

  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    receivedBytes += buffer.byteLength

    if (receivedBytes > MAX_LOGIN_BODY_BYTES) {
      return null
    }

    chunks.push(buffer)
  }

  try {
    const body: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    return isLoginBody(body) ? body : null
  } catch {
    return null
  }
}

function toPublicUser(user: MockUser): MockUser {
  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  }
}

function isUsersMutation(
  method: string | undefined,
  pathname: string,
): boolean {
  return (
    ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method ?? '') &&
    /^\/users(?:\/[^/]+)?\/?$/.test(pathname)
  )
}

function rejectUsersMutation(response: ServerResponse): void {
  response.setHeader('Allow', 'GET, HEAD, OPTIONS')
  sendJson(response, 405, { error: 'The users resource is read-only.' })
}

async function handleLogin(
  request: IncomingMessage,
  response: ServerResponse,
  database: Low<MockDatabase>,
  credentials: readonly DemoCredential[],
): Promise<void> {
  const body = await readLoginBody(request)

  if (!body) {
    sendJson(response, 400, {
      error: 'A valid username and password are required.',
    })
    return
  }

  const username = body.username.trim()
  const credential = credentials.find(
    (candidate) =>
      candidate.username === username && candidate.password === body.password,
  )
  const user = credential
    ? database.data.users.find(
        (candidate) => String(candidate.id) === credential.userId,
      )
    : undefined

  if (!user) {
    sendJson(response, 401, { error: 'Invalid username or password.' })
    return
  }

  sendJson(response, 200, toPublicUser(user))
}

export async function createMockApiServer(
  databasePath: string,
  credentials: readonly DemoCredential[] = demoCredentials,
): Promise<Server> {
  await prepareMockDatabase('prepare', databasePath)

  const adapter = new JSONFile<MockDatabase>(databasePath)
  const observer = new Observer(new NormalizedAdapter(adapter))
  const database = new Low<MockDatabase>(observer, {
    users: [],
    posts: [],
    comments: [],
  })
  await database.read()

  const jsonServerApp = createApp(database, { logger: false }) as JsonServerApp

  return createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname

    if (request.method === 'POST' && pathname === '/auth/login') {
      void handleLogin(request, response, database, credentials).catch(() => {
        if (!response.headersSent) {
          sendJson(response, 500, {
            error: 'The mock server returned an unexpected error.',
          })
        }
      })
      return
    }

    if (isUsersMutation(request.method, pathname)) {
      rejectUsersMutation(response)
      return
    }

    jsonServerApp.attach(request, response)
  })
}

async function run(): Promise<void> {
  const { values, positionals } = parseArgs({
    options: {
      host: { type: 'string', default: 'localhost' },
      port: { type: 'string', default: '3001' },
    },
    allowPositionals: true,
  })
  const databasePath = resolve(positionals[0] ?? 'mock-api/db.json')
  const port = Number.parseInt(values.port, 10)

  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    throw new Error(`Invalid port: ${values.port}`)
  }

  const server = await createMockApiServer(databasePath)
  server.listen(port, values.host, () => {
    console.log(`Mock API running at http://${values.host}:${port}`)
    console.log(`Database: ${databasePath}`)
  })

  const closeServer = () => {
    server.close(() => process.exit(0))
    server.closeAllConnections()
  }

  process.once('SIGINT', closeServer)
  process.once('SIGTERM', closeServer)
}

const isDirectExecution = process.argv[1]
  ? resolve(process.argv[1]) === fileURLToPath(import.meta.url)
  : false

if (isDirectExecution) {
  await run()
}
