// @vitest-environment happy-dom

import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PostSummary, PostsPage } from '../domain/post'
import {
  flushPromises,
  mountComponent,
} from '../../../shared/test/mountComponent'

const loadAllPosts = vi.fn<() => Promise<PostSummary[]>>()
const searchPosts =
  vi.fn<(term: string, page: number, perPage: number) => Promise<PostsPage>>()
vi.mock('../application/loadAllPosts', () => ({ loadAllPosts }))
vi.mock('../application/searchPosts', () => ({ searchPosts }))
const { default: HomeView } = await import('./HomeView.vue')

function makePost(
  index: number,
  overrides: Partial<PostSummary> = {},
): PostSummary {
  return {
    id: String(index),
    title: `Post ${index}`,
    excerpt: `Excerpt ${index}`,
    createdAt: '2026-01-01T00:00:00.000Z',
    tags: index % 2 ? ['vue'] : ['testing'],
    author: {
      id: index % 2 ? '1' : '2',
      username: index % 2 ? 'alice' : 'bob',
      email: '',
      avatar: '',
    },
    ...overrides,
  }
}
function router() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: { template: '<p />' } },
      {
        path: '/posts/:postId',
        name: 'post-detail',
        component: { template: '<p />' },
      },
    ],
  })
}
const mounted: Array<() => void> = []
afterEach(() => {
  mounted.splice(0).forEach((unmount) => unmount())
  vi.useRealTimers()
})
beforeEach(() => {
  loadAllPosts.mockReset()
  searchPosts.mockReset()
})

async function mountHome() {
  const wrapper = await mountComponent(HomeView, { plugins: [router()] })
  mounted.push(wrapper.unmount)
  await flushPromises()
  return wrapper
}

function change(control: HTMLInputElement | HTMLSelectElement, value: string) {
  control.value = value
  control.dispatchEvent(new Event('input', { bubbles: true }))
  control.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('HomeView', () => {
  it.each([
    [[], 'No posts available yet.'],
    [new Error('Posts unavailable'), 'Posts unavailable'],
  ])('renders initial empty and error states', async (result, message) => {
    if (result instanceof Error) {
      loadAllPosts.mockRejectedValue(result)
    } else {
      loadAllPosts.mockResolvedValue(result)
    }
    const wrapper = await mountHome()
    expect(wrapper.container.textContent).toContain(message)
  })

  it('paginates six cards locally and resets the page when a filter changes', async () => {
    loadAllPosts.mockResolvedValue(
      Array.from({ length: 8 }, (_, index) => makePost(index + 1)),
    )
    const wrapper = await mountHome()
    expect(
      wrapper.container.querySelectorAll('[aria-label="Posts feed"] a'),
    ).toHaveLength(6)
    expect(wrapper.container.textContent).toContain('Page 1 of 2')
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Next')!
      .click()
    await flushPromises()
    expect(
      wrapper.container.querySelectorAll('[aria-label="Posts feed"] a'),
    ).toHaveLength(2)

    change(wrapper.container.querySelectorAll('select')[0], '1')
    await flushPromises()
    expect(wrapper.container.textContent).not.toContain('Page 2 of 2')
    expect(wrapper.container.textContent).toContain('4 of 8 posts')
    expect(searchPosts).not.toHaveBeenCalled()
  })

  it('shows a filtered empty state and clears filters without remote traffic', async () => {
    loadAllPosts.mockResolvedValue([makePost(1), makePost(2)])
    const wrapper = await mountHome()
    change(wrapper.container.querySelectorAll('select')[0], '1')
    change(wrapper.container.querySelectorAll('select')[1], 'testing')
    await flushPromises()
    expect(wrapper.container.textContent).toContain(
      'No posts match the selected filters.',
    )
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Clear filters')!
      .click()
    await flushPromises()
    expect(wrapper.container.textContent).toContain('Post 1')
    expect(searchPosts).not.toHaveBeenCalled()
  })

  it('submits remote search, pages remotely, filters the current page and clears to base data', async () => {
    const base = [makePost(1), makePost(2)]
    loadAllPosts.mockResolvedValue(base)
    searchPosts
      .mockResolvedValueOnce({
        items: [makePost(20), makePost(21)],
        page: 1,
        perPage: 6,
        totalItems: 8,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        items: [makePost(22)],
        page: 2,
        perPage: 6,
        totalItems: 8,
        totalPages: 2,
      })
      .mockResolvedValueOnce({
        items: [makePost(20), makePost(21)],
        page: 1,
        perPage: 6,
        totalItems: 8,
        totalPages: 2,
      })
    const wrapper = await mountHome()
    change(
      wrapper.container.querySelector('input[type="search"]')!,
      '  architecture  ',
    )
    await flushPromises()
    wrapper.container
      .querySelector('form[role="search"]')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
    await flushPromises()
    expect(searchPosts).toHaveBeenCalledWith(
      'architecture',
      1,
      6,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    expect(wrapper.container.textContent).toContain('8 total')

    change(wrapper.container.querySelectorAll('select')[0], '1')
    await flushPromises()
    expect(wrapper.container.textContent).toContain('1 of 2 posts on this page')
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Next')!
      .click()
    await flushPromises()
    expect(searchPosts).toHaveBeenLastCalledWith(
      'architecture',
      2,
      6,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Previous')!
      .click()
    await flushPromises()
    expect(searchPosts).toHaveBeenLastCalledWith(
      'architecture',
      1,
      6,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Clear search')!
      .click()
    await flushPromises()
    expect(wrapper.container.textContent).toContain('Post 1')
    expect(wrapper.container.textContent).not.toContain('Post 22')
    ;[...wrapper.container.querySelectorAll('button')]
      .find((button) => button.textContent?.trim() === 'Clear filters')!
      .click()
    await flushPromises()
    expect(wrapper.container.textContent).toContain('Post 2')
  })
})
