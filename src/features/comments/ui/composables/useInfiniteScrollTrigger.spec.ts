import { nextTick, ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { useInfiniteScrollTrigger } from './useInfiniteScrollTrigger'

describe('useInfiniteScrollTrigger', () => {
  it('ignores callbacks from disconnected observers after target changes and reconnects', async () => {
    const firstTarget = {} as Element
    const secondTarget = {} as Element
    const target = ref<Element | null>(firstTarget)
    const enabled = ref(true)
    const onIntersect = vi.fn()
    const callbacks: IntersectionObserverCallback[] = []
    const disconnects: ReturnType<typeof vi.fn>[] = []
    const observes: ReturnType<typeof vi.fn>[] = []
    const createObserver = vi.fn(
      (nextCallback: IntersectionObserverCallback) => {
        callbacks.push(nextCallback)
        const disconnect = vi.fn()
        const observe = vi.fn()
        disconnects.push(disconnect)
        observes.push(observe)
        return { observe, disconnect } as unknown as IntersectionObserver
      },
    )
    const trigger = useInfiniteScrollTrigger({
      target,
      enabled,
      onIntersect,
      createObserver,
    })
    await nextTick()
    expect(observes[0]).toHaveBeenCalledWith(firstTarget)

    target.value = secondTarget
    await nextTick()
    expect(disconnects[0]).toHaveBeenCalledOnce()
    expect(observes[1]).toHaveBeenCalledWith(secondTarget)

    callbacks[0]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    expect(onIntersect).not.toHaveBeenCalled()
    expect(disconnects[1]).not.toHaveBeenCalled()

    callbacks[1]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    callbacks[1]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    expect(onIntersect).toHaveBeenCalledTimes(1)

    enabled.value = false
    await nextTick()
    enabled.value = true
    await nextTick()
    expect(createObserver).toHaveBeenCalledTimes(3)
    callbacks[1]?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    )
    expect(onIntersect).toHaveBeenCalledTimes(1)
    expect(disconnects[2]).not.toHaveBeenCalled()
    trigger.disconnect()
    expect(disconnects[2]).toHaveBeenCalled()
  })

  it('leaves manual loading available when IntersectionObserver is unavailable', async () => {
    const onIntersect = vi.fn()
    useInfiniteScrollTrigger({
      target: ref<Element | null>({} as Element),
      enabled: ref(true),
      onIntersect,
      createObserver: undefined,
    })
    await nextTick()
    expect(onIntersect).not.toHaveBeenCalled()
  })
})
