import { apiConfig, buildApiUrl } from '../../core/config/api'

type JsonPrimitive = null | boolean | number | string
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }

type HttpErrorDetails = {
  status?: number
  statusText?: string
  url?: string
  details?: JsonValue | Error | null
}

export class HttpError extends Error {
  status: number
  statusText: string
  url: string
  details: JsonValue | Error | null

  constructor(message: string, details: HttpErrorDetails = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = details.status ?? 0
    this.statusText = details.statusText ?? ''
    this.url = details.url ?? ''
    this.details = details.details ?? null
  }
}

function isJsonResponse(response: Response): boolean {
  return response.headers.get('content-type')?.includes('application/json') ?? false
}

async function parseResponseBody(response: Response): Promise<JsonValue | null> {
  if (!isJsonResponse(response)) {
    return null
  }

  return response.json() as Promise<JsonValue>
}

function resolveErrorMessage(response: Response, body: JsonValue | null): string {
  if (typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string' && body.message.trim()) {
    return body.message
  }

  if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string' && body.error.trim()) {
    return body.error
  }

  if (response.status >= 500) {
    return 'The server returned an unexpected error.'
  }

  return `The request failed with status ${response.status}.`
}

export async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const requestUrl = buildApiUrl(path)

  let response: Response

  try {
    response = await fetch(requestUrl, {
      ...options,
      headers: {
        ...apiConfig.defaultHeaders,
        ...options.headers,
      },
    })
  }
  catch (error: unknown) {
    throw new HttpError('The API is unreachable. Check that the mock server is running.', {
      details: error instanceof Error ? error : null,
      url: requestUrl,
    })
  }

  const responseBody = await parseResponseBody(response)

  if (!response.ok) {
    throw new HttpError(resolveErrorMessage(response, responseBody), {
      details: responseBody,
      status: response.status,
      statusText: response.statusText,
      url: requestUrl,
    })
  }

  return responseBody as T
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'An unexpected error occurred.'
}
