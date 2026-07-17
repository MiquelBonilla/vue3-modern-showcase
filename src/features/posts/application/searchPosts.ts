import type { PostsPage } from '../domain/post'
import { searchPostsPage } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

export async function searchPosts(searchTerm: string, page: number, perPage: number): Promise<PostsPage> {
  const response = await searchPostsPage(searchTerm, page, perPage)
  const items = await createPostSummaries(response.items)

  return {
    items,
    page,
    perPage,
    totalItems: response.totalItems,
    totalPages: response.totalPages,
  }
}
