import { describe, expect, it } from 'vitest'

import {
  findArchitectureViolations,
  type SourceModule,
} from './check-architecture'

describe('findArchitectureViolations', () => {
  it('accepts dependencies that point toward domain', () => {
    const modules: SourceModule[] = [
      {
        path: 'src/features/posts/application/loadPost.ts',
        content: "import type { Post } from '../domain/post'",
      },
      {
        path: 'src/features/posts/ui/PostView.vue',
        content: "import { loadPost } from '../application/loadPost'",
      },
    ]

    expect(findArchitectureViolations(modules)).toEqual([])
  })

  it('detects a domain dependency on infrastructure', () => {
    const modules: SourceModule[] = [
      {
        path: 'src/features/posts/domain/post.ts',
        content: "import { fetchPost } from '../infrastructure/postsApi'",
      },
    ]

    expect(findArchitectureViolations(modules)).toEqual([
      expect.objectContaining({
        rule: 'Domain must not depend on application, infrastructure, or UI.',
      }),
    ])
  })

  it('detects an infrastructure dependency on UI outside the composition root', () => {
    const modules: SourceModule[] = [
      {
        path: 'src/features/posts/infrastructure/postsApi.ts',
        content: "import PostView from '../ui/PostView.vue'",
      },
    ]

    expect(findArchitectureViolations(modules)).toEqual([
      expect.objectContaining({
        rule: 'Application and infrastructure must not depend on UI.',
      }),
    ])
  })

  it('detects imports from production code into test helpers', () => {
    const modules: SourceModule[] = [
      {
        path: 'src/features/posts/application/loadPost.ts',
        content:
          "import { mountComponent } from '../../../shared/test/mountComponent'",
      },
    ]

    expect(findArchitectureViolations(modules)).toEqual([
      expect.objectContaining({
        rule: 'Production modules must not import test code.',
      }),
    ])
  })
})
