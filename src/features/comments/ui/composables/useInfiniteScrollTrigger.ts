import { onBeforeUnmount, watch, type Ref } from 'vue'

type ObserverFactory = (
  callback: IntersectionObserverCallback,
) => IntersectionObserver

interface InfiniteScrollTriggerOptions {
  target: Ref<Element | null>
  enabled: Ref<boolean>
  onIntersect: () => void
  createObserver?: ObserverFactory
}

export function useInfiniteScrollTrigger(
  options: InfiniteScrollTriggerOptions,
) {
  let observer: IntersectionObserver | null = null
  let generation = 0
  const createObserver =
    options.createObserver ??
    (typeof IntersectionObserver === 'undefined'
      ? null
      : (callback: IntersectionObserverCallback) =>
          new IntersectionObserver(callback, { rootMargin: '160px 0px' }))

  function disconnect() {
    generation += 1
    const currentObserver = observer
    observer = null
    currentObserver?.disconnect()
  }

  function connect() {
    disconnect()
    if (!createObserver || !options.enabled.value || !options.target.value)
      return
    const currentGeneration = generation
    let currentObserver: IntersectionObserver | null = null
    currentObserver = createObserver((entries) => {
      if (
        currentGeneration !== generation ||
        observer !== currentObserver ||
        !options.enabled.value ||
        !entries.some((entry) => entry.isIntersecting)
      )
        return
      disconnect()
      options.onIntersect()
    })
    observer = currentObserver
    currentObserver.observe(options.target.value)
  }

  watch([options.target, options.enabled], connect, {
    immediate: true,
    flush: 'post',
  })
  onBeforeUnmount(disconnect)

  return { disconnect }
}
