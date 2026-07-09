import type { PostSummary, PostsPage, PostsQuery } from '../domain/post'
import { fetchPostsCollection } from '../infrastructure/postsApi'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'

function createExcerpt(body: string): string {
  if (body.length <= 140) {
    return body
  }

  return `${body.slice(0, 137).trimEnd()}...`
}

export async function loadPostsPage(query: PostsQuery = {}): Promise<PostsPage> {
  const page = query.page ?? 1
  const perPage = query.perPage ?? 10
  const searchTerm = query.searchTerm?.trim() ?? ''
  const response = await fetchPostsCollection({ page, perPage, searchTerm })
  const usersDirectory = await resolveUsersDirectory(response.items.map((post) => post.userId))

  const items: PostSummary[] = response.items.map((post) => ({
    id: String(post.id),
    title: post.title,
    excerpt: createExcerpt(post.body),
    author: usersDirectory.get(String(post.userId)) ?? null,
    tags: Array.isArray(post.tags) ? post.tags : [],
    createdAt: post.createdAt,
  }))

  return {
    items,
    page,
    perPage,
    totalItems: response.totalItems,
    totalPages: response.totalPages,
    searchTerm,
  }
}
