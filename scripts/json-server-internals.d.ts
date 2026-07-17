declare module 'json-server/lib/adapters/normalized-adapter.js' {
  import type { Adapter } from 'lowdb'

  export class NormalizedAdapter<T> implements Adapter<T> {
    constructor(adapter: Adapter<T>)
    read(): Promise<T | null>
    write(data: T): Promise<void>
  }
}

declare module 'json-server/lib/adapters/observer.js' {
  import type { Adapter } from 'lowdb'

  export class Observer<T> implements Adapter<T> {
    constructor(adapter: Adapter<T>)
    read(): Promise<T | null>
    write(data: T): Promise<void>
  }
}

declare module 'json-server/lib/app.js' {
  import type { IncomingMessage, ServerResponse } from 'node:http'
  import type { Low } from 'lowdb'

  interface JsonServerApp {
    attach(request: IncomingMessage, response: ServerResponse): void
  }

  export function createApp<T>(
    database: Low<T>,
    options?: { logger?: boolean; static?: string[] },
  ): JsonServerApp
}
