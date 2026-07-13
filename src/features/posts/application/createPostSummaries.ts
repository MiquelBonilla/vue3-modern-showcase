import { resolveUsersDirectory } from '../../../shared/lib/usersApi'
import type { PostSummary } from '../domain/post'
import type { ApiPost } from '../infrastructure/postsApi'

function createExcerpt(body: string): string {
  if (body.length <= 140) {
    return body
  }

  return `${body.slice(0, 137).trimEnd()}...`
}

export async function createPostSummaries(posts: ApiPost[]): Promise<PostSummary[]> {
  const usersDirectory = await resolveUsersDirectory(posts.map((post) => post.userId))

  return posts.map((post) => ({
    id: String(post.id),
    title: post.title,
    excerpt: createExcerpt(post.body),
    author: usersDirectory.get(String(post.userId)) ?? null,
    tags: Array.isArray(post.tags) ? post.tags : [],
    createdAt: post.createdAt,
  }))
}
