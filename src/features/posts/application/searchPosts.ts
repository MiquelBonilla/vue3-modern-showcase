import type { PostSummary } from '../domain/post'
import type { ApiPost } from '../infrastructure/postsApi'
import { searchPostsPage } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

const SEARCH_RESULTS_PER_PAGE = 20

export async function searchPosts(searchTerm: string): Promise<PostSummary[]> {
  const posts: ApiPost[] = []
  let page = 1
  let totalPages = 1

  do {
    const response = await searchPostsPage(searchTerm, page, SEARCH_RESULTS_PER_PAGE)
    posts.push(...response.items)
    totalPages = response.totalPages
    page += 1
  } while (page <= totalPages)

  return createPostSummaries(posts)
}
