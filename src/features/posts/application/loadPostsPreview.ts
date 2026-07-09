import type { ApiPost } from '../infrastructure/postsApi'
import { fetchPostsPreview } from '../infrastructure/postsApi'

export interface PostPreview {
  id: string
  title: string
  excerpt: string
  authorId: string
  tags: string[]
  createdAt: string
}

function normalizePostSummary(post: ApiPost): PostPreview {
  return {
    id: String(post.id),
    title: post.title,
    excerpt: post.body,
    authorId: String(post.userId),
    tags: Array.isArray(post.tags) ? post.tags : [],
    createdAt: post.createdAt,
  }
}

export async function loadPostsPreview(): Promise<PostPreview[]> {
  const response = await fetchPostsPreview()
  return response.data.map(normalizePostSummary)
}
