// @vitest-environment happy-dom

import { afterEach, describe, expect, it } from 'vitest'
import type { PostDetail } from '../domain/post'
import { mountComponent } from '../../../shared/test/mountComponent'
import PostArticle from './PostArticle.vue'

const mounted: Array<() => void> = []
afterEach(() => mounted.splice(0).forEach((unmount) => unmount()))

const post: PostDetail = {
  id: '1',
  title: 'Architecture',
  body: 'A focused body',
  createdAt: '2026-02-03T00:00:00.000Z',
  tags: ['vue', 'testing'],
  author: {
    id: '1',
    username: 'alice',
    email: 'alice@example.com',
    avatar: '',
  },
}

describe('PostArticle', () => {
  it('renders the author, semantic date, body and labelled tags', async () => {
    const wrapper = await mountComponent(PostArticle, {
      props: { post, formattedDate: 'Feb 3, 2026' },
    })
    mounted.push(wrapper.unmount)
    expect(wrapper.container.querySelector('h1')?.textContent).toBe(
      'Architecture',
    )
    expect(
      wrapper.container.querySelector('time')?.getAttribute('datetime'),
    ).toBe(post.createdAt)
    expect(
      wrapper.container.querySelector('[aria-label="Post tags"]')?.textContent,
    ).toContain('testing')
    expect(wrapper.container.textContent).toContain('alice')
    expect(wrapper.container.textContent).toContain('A focused body')
  })

  it('falls back to an unknown author and omits an empty tag list', async () => {
    const wrapper = await mountComponent(PostArticle, {
      props: {
        post: { ...post, author: null, tags: [] },
        formattedDate: 'Feb 3, 2026',
      },
    })
    mounted.push(wrapper.unmount)
    expect(wrapper.container.textContent).toContain('Unknown author')
    expect(wrapper.container.querySelector('ul')).toBeNull()
  })
})
