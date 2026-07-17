import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PostsPage } from '../../domain/post'
import { createPostSearchCoordinator } from './createPostSearchCoordinator'

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

const emptyPage: PostsPage = {
  items: [],
  page: 1,
  perPage: 6,
  totalItems: 0,
  totalPages: 1,
}

function setup(execute = vi.fn().mockResolvedValue(emptyPage)) {
  const callbacks = {
    onStart: vi.fn(),
    onSuccess: vi.fn(),
    onError: vi.fn(),
    onFinish: vi.fn(),
    onEmpty: vi.fn(),
  }
  const coordinator = createPostSearchCoordinator({ execute, ...callbacks })

  return { coordinator, execute, callbacks }
}

describe('createPostSearchCoordinator', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('runs only the latest trimmed term after 400 ms', async () => {
    const { coordinator, execute } = setup()

    coordinator.schedule('v')
    await vi.advanceTimersByTimeAsync(250)
    coordinator.schedule('  vue  ')
    await vi.advanceTimersByTimeAsync(399)

    expect(execute).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)

    expect(execute).toHaveBeenCalledOnce()
    expect(execute).toHaveBeenCalledWith('vue', 1, expect.any(AbortSignal))
  })

  it('submits immediately and removes the pending debounced call', async () => {
    const { coordinator, execute } = setup()

    coordinator.schedule('vue')
    await coordinator.submit('  vite  ')
    await vi.advanceTimersByTimeAsync(400)

    expect(execute).toHaveBeenCalledOnce()
    expect(execute).toHaveBeenCalledWith('vite', 1, expect.any(AbortSignal))
  })

  it('aborts active work as soon as input changes and ignores its rejection', async () => {
    const firstRequest = createDeferred<PostsPage>()
    const execute = vi
      .fn()
      .mockReturnValueOnce(firstRequest.promise)
      .mockResolvedValueOnce(emptyPage)
    const { coordinator, callbacks } = setup(execute)

    coordinator.schedule('old')
    await vi.advanceTimersByTimeAsync(400)
    const firstSignal = execute.mock.calls[0]?.[2] as AbortSignal

    coordinator.schedule('new')
    expect(firstSignal.aborted).toBe(true)

    firstRequest.reject(new Error('wrapped abort failure'))
    await Promise.resolve()
    expect(callbacks.onError).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(400)
    expect(execute).toHaveBeenLastCalledWith('new', 1, expect.any(AbortSignal))
  })

  it('lets a new page cancel an older request and only publishes the latest result', async () => {
    const firstRequest = createDeferred<PostsPage>()
    const secondPage = { ...emptyPage, page: 2 }
    const execute = vi
      .fn()
      .mockReturnValueOnce(firstRequest.promise)
      .mockResolvedValueOnce(secondPage)
    const { coordinator, callbacks } = setup(execute)

    const firstRun = coordinator.loadPage('vue', 1)
    await coordinator.loadPage('vue', 2)
    firstRequest.resolve(emptyPage)
    await firstRun

    expect(callbacks.onSuccess).toHaveBeenCalledOnce()
    expect(callbacks.onSuccess).toHaveBeenCalledWith(secondPage, 'vue')
  })

  it('clears pending and active work while keeping cancellation silent', async () => {
    const request = createDeferred<PostsPage>()
    const { coordinator, execute, callbacks } = setup(
      vi.fn().mockReturnValue(request.promise),
    )

    coordinator.schedule('pending')
    coordinator.clear()
    await vi.advanceTimersByTimeAsync(400)
    expect(execute).not.toHaveBeenCalled()
    expect(callbacks.onEmpty).toHaveBeenCalledOnce()

    const running = coordinator.submit('active')
    const signal = execute.mock.calls[0]?.[2] as AbortSignal
    coordinator.clear()
    request.reject(new Error('abort wrapped by HTTP layer'))
    await running

    expect(signal.aborted).toBe(true)
    expect(callbacks.onError).not.toHaveBeenCalled()
  })

  it('treats an empty input as an immediate clear and aborts the previous term', async () => {
    const request = createDeferred<PostsPage>()
    const { coordinator, execute, callbacks } = setup(
      vi.fn().mockReturnValue(request.promise),
    )

    const running = coordinator.submit('vue')
    const signal = execute.mock.calls[0]?.[2] as AbortSignal
    coordinator.schedule('   ')
    request.reject(new Error('cancelled'))
    await running
    await vi.advanceTimersByTimeAsync(400)

    expect(signal.aborted).toBe(true)
    expect(callbacks.onEmpty).toHaveBeenCalledOnce()
    expect(callbacks.onError).not.toHaveBeenCalled()
    expect(execute).toHaveBeenCalledOnce()
  })

  it('aborts on dispose and reports only genuine request failures', async () => {
    const failedRequest = vi
      .fn()
      .mockRejectedValue(new Error('server unavailable'))
    const failureSetup = setup(failedRequest)

    await failureSetup.coordinator.submit('vue')
    expect(failureSetup.callbacks.onError).toHaveBeenCalledOnce()

    const pendingRequest = createDeferred<PostsPage>()
    const disposeSetup = setup(vi.fn().mockReturnValue(pendingRequest.promise))
    const running = disposeSetup.coordinator.submit('vite')
    const signal = disposeSetup.execute.mock.calls[0]?.[2] as AbortSignal
    disposeSetup.coordinator.dispose()
    pendingRequest.reject(new Error('cancelled'))
    await running

    expect(signal.aborted).toBe(true)
    expect(disposeSetup.callbacks.onError).not.toHaveBeenCalled()

    disposeSetup.coordinator.schedule('never runs')
    disposeSetup.coordinator.dispose()
    await vi.advanceTimersByTimeAsync(400)
    expect(disposeSetup.execute).toHaveBeenCalledOnce()
  })
})
