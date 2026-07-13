import type { PostsPage, PostsQuery } from '../domain/post'
import { fetchPostsCollection } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

export async function loadPostsPage(query: PostsQuery = {}): Promise<PostsPage> {
  const page = query.page ?? 1
  const perPage = query.perPage ?? 10
  const searchTerm = query.searchTerm?.trim() ?? ''
  const response = await fetchPostsCollection({ page, perPage, searchTerm })
  const items = await createPostSummaries(response.items)

  return {
    items,
    page,
    perPage,
    totalItems: response.totalItems,
    totalPages: response.totalPages,
    searchTerm,
  }
}
