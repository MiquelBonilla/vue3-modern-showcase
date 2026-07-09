import type { PostSummary } from '../domain/post'
import { loadPostsPage } from './loadPostsPage'

export type PostPreview = PostSummary

export async function loadPostsPreview(): Promise<PostPreview[]> {
  const response = await loadPostsPage({ page: 1, perPage: 6 })
  return response.items
}
