import { fetchPostsPreview } from '../infrastructure/postsApi'

function normalizePostSummary(post) {
  return {
    id: String(post.id),
    title: post.title,
    excerpt: post.body,
    authorId: String(post.userId),
    tags: Array.isArray(post.tags) ? post.tags : [],
    createdAt: post.createdAt,
  }
}

function normalizePostsResponse(response) {
  const items = Array.isArray(response?.data) ? response.data : response

  if (!Array.isArray(items)) {
    return []
  }

  return items.map(normalizePostSummary)
}

export async function loadPostsPreview() {
  const response = await fetchPostsPreview()
  return normalizePostsResponse(response)
}
