import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiConfig } from '../../core/config/api'
import { HttpError, requestJson } from './http'

const requestUrl = 'http://localhost:3001/example'

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    ...init,
  })
}

function abortableFetch(): ReturnType<typeof vi.fn<typeof fetch>> {
  return vi.fn<typeof fetch>(
    (_input, init) =>
      new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal

        if (signal?.aborted) {
          reject(signal.reason)
          return
        }

        signal?.addEventListener('abort', () => reject(signal.reason), {
          once: true,
        })
      }),
  )
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('requestJson', () => {
  it('returns valid JSON and applies the default timeout', async () => {
    vi.useFakeTimers()
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(requestJson('/example')).resolves.toEqual({ ok: true })

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(clearTimeoutSpy).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('aborts after the default timeout and reports a distinct transport error', async () => {
    vi.useFakeTimers()
    const fetchMock = abortableFetch()
    vi.stubGlobal('fetch', fetchMock)

    const request = requestJson('/example')
    const expectation = expect(request).rejects.toMatchObject({
      name: 'HttpError',
      message: `The request timed out after ${apiConfig.requestTimeoutMs} milliseconds.`,
      status: 0,
      url: requestUrl,
    })
    await vi.advanceTimersByTimeAsync(apiConfig.requestTimeoutMs)

    await expectation
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(true)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses a custom timeout and never passes timeoutMs to fetch', async () => {
    vi.useFakeTimers()
    const fetchMock = abortableFetch()
    vi.stubGlobal('fetch', fetchMock)

    const request = requestJson('/example', {
      method: 'POST',
      body: '{}',
      timeoutMs: 25,
    })
    const expectation = expect(request).rejects.toMatchObject({
      message: 'The request timed out after 25 milliseconds.',
    })
    await vi.advanceTimersByTimeAsync(25)

    await expectation
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      method: 'POST',
      body: '{}',
    })
    expect(fetchMock.mock.calls[0]?.[1]).not.toHaveProperty('timeoutMs')
  })

  it('allows timeout zero to disable the timer', async () => {
    vi.useFakeTimers()
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(null))
    vi.stubGlobal('fetch', fetchMock)

    await expect(requestJson('/example', { timeoutMs: 0 })).resolves.toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid timeout %s before fetch',
    async (timeoutMs) => {
      const fetchMock = vi.fn<typeof fetch>()
      vi.stubGlobal('fetch', fetchMock)

      await expect(requestJson('/example', { timeoutMs })).rejects.toThrow(
        'timeoutMs must be a non-negative finite integer.',
      )
      expect(fetchMock).not.toHaveBeenCalled()
    },
  )

  it('preserves an external cancellation that happens during fetch', async () => {
    vi.useFakeTimers()
    const fetchMock = abortableFetch()
    const controller = new AbortController()
    const cancellation = new DOMException('Search superseded.', 'AbortError')
    vi.stubGlobal('fetch', fetchMock)

    const request = requestJson('/example', { signal: controller.signal })
    controller.abort(cancellation)

    await expect(request).rejects.toBe(cancellation)
    expect(fetchMock.mock.calls[0]?.[1]?.signal).not.toBe(controller.signal)
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.reason).toBe(cancellation)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves a signal that was already cancelled', async () => {
    const fetchMock = abortableFetch()
    const controller = new AbortController()
    const cancellation = new DOMException('Already cancelled.', 'AbortError')
    controller.abort(cancellation)
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      requestJson('/example', { signal: controller.signal }),
    ).rejects.toBe(cancellation)
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.reason).toBe(cancellation)
  })

  it('keeps the first abort cause when external cancellation wins the race', async () => {
    vi.useFakeTimers()
    const fetchMock = abortableFetch()
    const controller = new AbortController()
    const cancellation = new DOMException('Cancelled first.', 'AbortError')
    vi.stubGlobal('fetch', fetchMock)

    const request = requestJson('/example', {
      signal: controller.signal,
      timeoutMs: 20,
    })
    const expectation = expect(request).rejects.toBe(cancellation)
    controller.abort(cancellation)
    await vi.advanceTimersByTimeAsync(20)

    await expectation
  })

  it('keeps timeout as the first cause when external cancellation follows it', async () => {
    vi.useFakeTimers()
    const fetchMock = abortableFetch()
    const controller = new AbortController()
    vi.stubGlobal('fetch', fetchMock)

    const request = requestJson('/example', {
      signal: controller.signal,
      timeoutMs: 20,
    })
    const expectation = expect(request).rejects.toMatchObject({
      name: 'HttpError',
      message: 'The request timed out after 20 milliseconds.',
    })
    await vi.advanceTimersByTimeAsync(20)
    controller.abort(new DOMException('Too late.', 'AbortError'))

    await expectation
  })

  it('preserves external cancellation while consuming a JSON body', async () => {
    const controller = new AbortController()
    const cancellation = new DOMException(
      'Cancelled while parsing.',
      'AbortError',
    )
    const response = jsonResponse({ pending: true })
    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      vi.spyOn(response, 'json').mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener(
              'abort',
              () => reject(init.signal?.reason),
              { once: true },
            )
          }),
      )
      return response
    })
    vi.stubGlobal('fetch', fetchMock)

    const expectation = expect(
      requestJson('/example', { signal: controller.signal }),
    ).rejects.toBe(cancellation)
    await Promise.resolve()
    controller.abort(cancellation)

    await expectation
  })

  it('reports timeout while consuming a JSON body', async () => {
    vi.useFakeTimers()
    const response = jsonResponse({ pending: true })
    const fetchMock = vi.fn<typeof fetch>(async (_input, init) => {
      vi.spyOn(response, 'json').mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener(
              'abort',
              () => reject(init.signal?.reason),
              { once: true },
            )
          }),
      )
      return response
    })
    vi.stubGlobal('fetch', fetchMock)

    const expectation = expect(
      requestJson('/example', { timeoutMs: 15 }),
    ).rejects.toMatchObject({
      name: 'HttpError',
      message: 'The request timed out after 15 milliseconds.',
    })
    await vi.advanceTimersByTimeAsync(15)

    await expectation
  })

  it('removes the external abort listener and timer after success', async () => {
    vi.useFakeTimers()
    const controller = new AbortController()
    const addSpy = vi.spyOn(controller.signal, 'addEventListener')
    const removeSpy = vi.spyOn(controller.signal, 'removeEventListener')
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([])),
    )

    await requestJson('/example', { signal: controller.signal })

    expect(addSpy).toHaveBeenCalledWith('abort', expect.any(Function), {
      once: true,
    })
    expect(removeSpy).toHaveBeenCalledWith('abort', addSpy.mock.calls[0]?.[1])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('removes the external listener after HTTP, parsing, network, cancellation and timeout exits', async () => {
    vi.useFakeTimers()

    const run = async (
      fetchImplementation: typeof fetch,
      finish?: (controller: AbortController) => Promise<void> | void,
    ): Promise<void> => {
      const controller = new AbortController()
      const removeSpy = vi.spyOn(controller.signal, 'removeEventListener')
      vi.stubGlobal('fetch', vi.fn(fetchImplementation))
      const request = requestJson('/example', {
        signal: controller.signal,
        timeoutMs: 5,
      })
      const rejection = request.catch(() => undefined)
      await finish?.(controller)
      await rejection
      expect(removeSpy).toHaveBeenCalledOnce()
      expect(vi.getTimerCount()).toBe(0)
    }

    await run(async () => jsonResponse({ message: 'Nope' }, { status: 400 }))
    await run(
      async () =>
        new Response('{', { headers: { 'content-type': 'application/json' } }),
    )
    await run(async () => {
      throw new TypeError('offline')
    })
    await run(abortableFetch() as typeof fetch, (controller) =>
      controller.abort(),
    )
    await run(abortableFetch() as typeof fetch, async () => {
      await vi.advanceTimersByTimeAsync(5)
    })
  })

  it('merges object headers case-insensitively while preserving request options', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(null))
    vi.stubGlobal('fetch', fetchMock)

    await requestJson('/example', {
      method: 'PATCH',
      body: '{"ok":true}',
      credentials: 'include',
      headers: { accept: 'application/problem+json', 'x-request-id': '123' },
    })

    const init = fetchMock.mock.calls[0]?.[1]
    const headers = new Headers(init?.headers)
    expect(headers.get('accept')).toBe('application/problem+json')
    expect(headers.get('x-request-id')).toBe('123')
    expect(
      [...headers.keys()].filter((name) => name === 'accept'),
    ).toHaveLength(1)
    expect(init).toMatchObject({
      method: 'PATCH',
      body: '{"ok":true}',
      credentials: 'include',
    })
  })

  it.each([
    new Headers([
      ['Accept', 'text/json'],
      ['X-Mode', 'headers'],
    ]),
    [
      ['ACCEPT', 'application/vnd.api+json'],
      ['X-Mode', 'tuples'],
    ] as [string, string][],
  ])('merges HeadersInit form %# over defaults', async (headers) => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(null))
    vi.stubGlobal('fetch', fetchMock)

    await requestJson('/example', { headers })

    const sentHeaders = new Headers(fetchMock.mock.calls[0]?.[1]?.headers)
    expect(sentHeaders.get('accept')).toBe(new Headers(headers).get('accept'))
    expect(sentHeaders.get('x-mode')).toBe(new Headers(headers).get('x-mode'))
  })

  it('keeps the default Accept header when no override is provided', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(jsonResponse(null))
    vi.stubGlobal('fetch', fetchMock)

    await requestJson('/example')

    expect(
      new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('accept'),
    ).toBe('application/json')
  })

  it('returns null for successful non-JSON responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockResolvedValue(new Response('plain text')),
    )

    await expect(requestJson('/example')).resolves.toBeNull()
  })

  it.each([200, 422])(
    'wraps invalid declared JSON with response metadata for status %s',
    async (status) => {
      const syntaxError = new SyntaxError('Unexpected end of JSON input')
      const response = new Response(null, {
        status,
        statusText: status === 200 ? 'OK' : 'Unprocessable Content',
        headers: { 'content-type': 'application/problem+json; charset=utf-8' },
      })
      vi.spyOn(response, 'json').mockRejectedValue(syntaxError)
      vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(response))

      const rejection = requestJson('/example').catch((error: unknown) => error)

      await expect(rejection).resolves.toMatchObject({
        name: 'HttpError',
        message: 'The API returned invalid JSON.',
        status,
        statusText: response.statusText,
        url: requestUrl,
        details: syntaxError,
      })
    },
  )

  it.each([
    [{ message: 'Explicit message' }, 400, 'Explicit message'],
    [{ error: 'Explicit error' }, 401, 'Explicit error'],
    [{}, 404, 'The request failed with status 404.'],
    [{}, 500, 'The server returned an unexpected error.'],
  ])(
    'preserves JSON HTTP error semantics for status %s',
    async (body, status, message) => {
      vi.stubGlobal(
        'fetch',
        vi.fn<typeof fetch>().mockResolvedValue(jsonResponse(body, { status })),
      )

      await expect(requestJson('/example')).rejects.toMatchObject({
        name: 'HttpError',
        message,
        status,
        details: body,
        url: requestUrl,
      })
    },
  )

  it('preserves null details for a non-JSON HTTP error', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response('Nope', { status: 404 })),
    )

    await expect(requestJson('/example')).rejects.toMatchObject({
      message: 'The request failed with status 404.',
      details: null,
      status: 404,
    })
  })

  it('preserves the original error as details for a network failure and clears its timer', async () => {
    vi.useFakeTimers()
    const networkError = new TypeError('Failed to fetch')
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>().mockRejectedValue(networkError),
    )

    await expect(requestJson('/example')).rejects.toMatchObject({
      name: 'HttpError',
      message: 'The API is unreachable. Check that the mock server is running.',
      details: networkError,
      url: requestUrl,
    })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('uses HttpError instances for timeout and invalid JSON failures', async () => {
    const response = new Response('{', {
      headers: { 'content-type': 'application/json' },
    })
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(response))

    await expect(requestJson('/example')).rejects.toBeInstanceOf(HttpError)
  })
})
