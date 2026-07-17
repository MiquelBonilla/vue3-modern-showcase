import type { PostsPage } from '../domain/post'
import { searchPostsPage } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

export interface SearchPostsOptions {
  signal?: AbortSignal
}

export async function searchPosts(
  searchTerm: string,
  page: number,
  perPage: number,
  options: SearchPostsOptions = {},
): Promise<PostsPage> {
  const response = await searchPostsPage(searchTerm, page, perPage, options)
  const items = await createPostSummaries(response.items, options)

  return {
    items,
    page,
    perPage,
    totalItems: response.totalItems,
    totalPages: response.totalPages,
  }
}
