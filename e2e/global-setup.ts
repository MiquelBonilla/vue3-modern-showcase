import type { Server } from 'node:http'
import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

import { createServer as createViteServer, type ViteDevServer } from 'vite'

import { createMockApiServer } from '../scripts/mock-api-server'
import { prepareMockDatabase } from '../scripts/mock-api'

const apiHost = '127.0.0.1'
const apiPort = 3002
const appHost = '127.0.0.1'
const appPort = 4173
const databaseDirectory = resolve('.tmp/e2e')
const databasePath = resolve(databaseDirectory, 'db.json')

function listen(server: Server): Promise<void> {
  return new Promise((resolveListen, reject) => {
    server.once('error', reject)
    server.listen(apiPort, apiHost, () => {
      server.off('error', reject)
      resolveListen()
    })
  })
}

function closeApiServer(server: Server): Promise<void> {
  return new Promise((resolveClose, reject) => {
    server.close((error) => {
      if (error) {
        reject(error)
        return
      }

      resolveClose()
    })
    server.closeAllConnections()
  })
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  await prepareMockDatabase('reset', databasePath)

  const apiServer = await createMockApiServer(databasePath)
  await listen(apiServer)

  let viteServer: ViteDevServer | undefined

  try {
    viteServer = await createViteServer({
      configFile: resolve('vite.config.ts'),
      server: {
        host: appHost,
        port: appPort,
        strictPort: true,
      },
      define: {
        'import.meta.env.VITE_API_BASE_URL': JSON.stringify(
          `http://${apiHost}:${apiPort}`,
        ),
      },
    })
    await viteServer.listen()
  } catch (error) {
    await closeApiServer(apiServer)
    await rm(databaseDirectory, { recursive: true, force: true })
    throw error
  }

  return async () => {
    try {
      await viteServer.close()
    } finally {
      try {
        await closeApiServer(apiServer)
      } finally {
        await rm(databaseDirectory, { recursive: true, force: true })
      }
    }
  }
}
