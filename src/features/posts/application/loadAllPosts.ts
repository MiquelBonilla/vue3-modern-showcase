import type { PostSummary } from '../domain/post'
import { fetchAllPosts } from '../infrastructure/postsApi'
import { createPostSummaries } from './createPostSummaries'

export async function loadAllPosts(): Promise<PostSummary[]> {
  const posts = await fetchAllPosts()
  return createPostSummaries(posts)
}
