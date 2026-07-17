import type { PostsPage } from '../../domain/post'

interface PostSearchCoordinatorOptions {
  debounceMs?: number
  execute: (
    searchTerm: string,
    page: number,
    signal: AbortSignal,
  ) => Promise<PostsPage>
  onStart: () => void
  onSuccess: (response: PostsPage, searchTerm: string) => void
  onError: (error: unknown) => void
  onFinish: () => void
  onEmpty: () => void
}

export interface PostSearchCoordinator {
  schedule: (searchTerm: string) => void
  submit: (searchTerm: string) => Promise<void>
  loadPage: (searchTerm: string, page: number) => Promise<void>
  clear: () => void
  dispose: () => void
}

export function createPostSearchCoordinator(
  options: PostSearchCoordinatorOptions,
): PostSearchCoordinator {
  const debounceMs = options.debounceMs ?? 400
  let debounceTimer: ReturnType<typeof setTimeout> | undefined
  let activeController: AbortController | undefined
  let latestRequestId = 0

  function cancelDebounce() {
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer)
      debounceTimer = undefined
    }
  }

  function cancelActiveRequest() {
    if (!activeController) {
      return
    }

    latestRequestId += 1
    activeController.abort()
    activeController = undefined
    options.onFinish()
  }

  async function execute(searchTerm: string, page: number) {
    cancelDebounce()
    cancelActiveRequest()

    const normalizedTerm = searchTerm.trim()

    if (!normalizedTerm) {
      options.onEmpty()
      return
    }

    const controller = new AbortController()
    const requestId = ++latestRequestId
    activeController = controller
    options.onStart()

    try {
      const response = await options.execute(
        normalizedTerm,
        page,
        controller.signal,
      )

      if (requestId === latestRequestId && !controller.signal.aborted) {
        options.onSuccess(response, normalizedTerm)
      }
    } catch (error) {
      if (requestId === latestRequestId && !controller.signal.aborted) {
        options.onError(error)
      }
    } finally {
      if (requestId === latestRequestId) {
        activeController = undefined
        options.onFinish()
      }
    }
  }

  function schedule(searchTerm: string) {
    cancelDebounce()
    cancelActiveRequest()

    const normalizedTerm = searchTerm.trim()

    if (!normalizedTerm) {
      options.onEmpty()
      return
    }

    debounceTimer = setTimeout(() => {
      debounceTimer = undefined
      void execute(normalizedTerm, 1)
    }, debounceMs)
  }

  function clear() {
    cancelDebounce()
    cancelActiveRequest()
    options.onEmpty()
  }

  function dispose() {
    cancelDebounce()
    cancelActiveRequest()
  }

  return {
    schedule,
    submit: (searchTerm) => execute(searchTerm, 1),
    loadPage: execute,
    clear,
    dispose,
  }
}
