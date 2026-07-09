import { apiConfig, buildApiUrl } from '../../core/config/api'

export class HttpError extends Error {
  constructor(message, details = {}) {
    super(message)
    this.name = 'HttpError'
    this.status = details.status ?? 0
    this.statusText = details.statusText ?? ''
    this.url = details.url ?? ''
    this.details = details.details ?? null
  }
}

function isJsonResponse(response) {
  return response.headers.get('content-type')?.includes('application/json') ?? false
}

async function parseResponseBody(response) {
  if (!isJsonResponse(response)) {
    return null
  }

  return response.json()
}

function resolveErrorMessage(response, body) {
  if (typeof body?.message === 'string' && body.message.trim()) {
    return body.message
  }

  if (typeof body?.error === 'string' && body.error.trim()) {
    return body.error
  }

  if (response.status >= 500) {
    return 'The server returned an unexpected error.'
  }

  return `The request failed with status ${response.status}.`
}

export async function requestJson(path, options = {}) {
  const requestUrl = buildApiUrl(path)

  let response

  try {
    response = await fetch(requestUrl, {
      ...options,
      headers: {
        ...apiConfig.defaultHeaders,
        ...options.headers,
      },
    })
  }
  catch (error) {
    throw new HttpError('The API is unreachable. Check that the mock server is running.', {
      details: error,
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

  return responseBody
}

export function getErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'An unexpected error occurred.'
}
