import { apiConfig, buildApiUrl } from '../../core/config/api'

type JsonPrimitive = null | boolean | number | string
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue }

type HttpErrorDetails = {
  status?: number
  statusText?: string
  url?: string
  details?: JsonValue | Error | null
}

interface RequestJsonOptions extends RequestInit {
  timeoutMs?: number
}

type AbortCause = 'external' | 'timeout' | null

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
  const mediaType = response.headers
    .get('content-type')
    ?.split(';', 1)[0]
    ?.trim()
    .toLowerCase()

  return (
    mediaType === 'application/json' || mediaType?.endsWith('+json') === true
  )
}

function createTimeoutError(
  requestUrl: string,
  timeoutMs: number,
  error: unknown,
): HttpError {
  return new HttpError(
    `The request timed out after ${timeoutMs} milliseconds.`,
    {
      details: error instanceof Error ? error : null,
      url: requestUrl,
    },
  )
}

async function parseResponseBody(
  response: Response,
  requestUrl: string,
  timeoutMs: number,
  getAbortCause: () => AbortCause,
): Promise<JsonValue | null> {
  if (!isJsonResponse(response)) {
    return null
  }

  try {
    return (await response.json()) as JsonValue
  } catch (error: unknown) {
    if (getAbortCause() === 'external') {
      throw error
    }

    if (getAbortCause() === 'timeout') {
      throw createTimeoutError(requestUrl, timeoutMs, error)
    }

    throw new HttpError('The API returned invalid JSON.', {
      details: error instanceof Error ? error : null,
      status: response.status,
      statusText: response.statusText,
      url: requestUrl,
    })
  }
}

function resolveErrorMessage(
  response: Response,
  body: JsonValue | null,
): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string' &&
    body.message.trim()
  ) {
    return body.message
  }

  if (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof body.error === 'string' &&
    body.error.trim()
  ) {
    return body.error
  }

  if (response.status >= 500) {
    return 'The server returned an unexpected error.'
  }

  return `The request failed with status ${response.status}.`
}

function resolveTimeoutMs(timeoutMs: number | undefined): number {
  const resolvedTimeoutMs = timeoutMs ?? apiConfig.requestTimeoutMs

  if (
    !Number.isFinite(resolvedTimeoutMs) ||
    !Number.isInteger(resolvedTimeoutMs) ||
    resolvedTimeoutMs < 0
  ) {
    throw new TypeError('timeoutMs must be a non-negative finite integer.')
  }

  return resolvedTimeoutMs
}

function mergeHeaders(headers: HeadersInit | undefined): Headers {
  const mergedHeaders = new Headers(apiConfig.defaultHeaders)

  new Headers(headers).forEach((value, name) => {
    mergedHeaders.set(name, value)
  })

  return mergedHeaders
}

export async function requestJson(
  path: string,
  options: RequestJsonOptions = {},
): Promise<unknown> {
  const { timeoutMs, signal: externalSignal, ...requestOptions } = options
  const resolvedTimeoutMs = resolveTimeoutMs(timeoutMs)
  const requestUrl = buildApiUrl(path)
  const controller = new AbortController()
  let abortCause: AbortCause = null
  let timeoutId: ReturnType<typeof setTimeout> | undefined

  const abortFromExternalSignal = (): void => {
    if (abortCause !== null) {
      return
    }

    abortCause = 'external'
    controller.abort(externalSignal?.reason)
  }

  if (externalSignal?.aborted) {
    abortFromExternalSignal()
  } else {
    externalSignal?.addEventListener('abort', abortFromExternalSignal, {
      once: true,
    })
  }

  if (resolvedTimeoutMs > 0 && abortCause === null) {
    timeoutId = setTimeout(() => {
      if (abortCause !== null) {
        return
      }

      abortCause = 'timeout'
      controller.abort(
        new DOMException('The request timed out.', 'TimeoutError'),
      )
    }, resolvedTimeoutMs)
  }

  try {
    let response: Response

    try {
      response = await fetch(requestUrl, {
        ...requestOptions,
        headers: mergeHeaders(requestOptions.headers),
        signal: controller.signal,
      })
    } catch (error: unknown) {
      if (abortCause === 'external') {
        throw error
      }

      if (abortCause === 'timeout') {
        throw createTimeoutError(requestUrl, resolvedTimeoutMs, error)
      }

      throw new HttpError(
        'The API is unreachable. Check that the mock server is running.',
        {
          details: error instanceof Error ? error : null,
          url: requestUrl,
        },
      )
    }

    const responseBody = await parseResponseBody(
      response,
      requestUrl,
      resolvedTimeoutMs,
      () => abortCause,
    )

    if (!response.ok) {
      throw new HttpError(resolveErrorMessage(response, responseBody), {
        details: responseBody,
        status: response.status,
        statusText: response.statusText,
        url: requestUrl,
      })
    }

    return responseBody
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId)
    }

    externalSignal?.removeEventListener('abort', abortFromExternalSignal)
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'An unexpected error occurred.'
}
