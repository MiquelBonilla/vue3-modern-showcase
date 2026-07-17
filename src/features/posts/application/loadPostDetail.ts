import type { PostDetail } from '../domain/post'
import { fetchPostById } from '../infrastructure/postsApi'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'

export async function loadPostDetail(
  postId: string,
): Promise<PostDetail | null> {
  const post = await fetchPostById(postId)

  if (!post) {
    return null
  }

  const usersDirectory = await resolveUsersDirectory([post.userId])

  return {
    id: String(post.id),
    title: post.title,
    body: post.body,
    author: usersDirectory.get(String(post.userId)) ?? null,
    tags: Array.isArray(post.tags) ? post.tags : [],
    createdAt: post.createdAt,
  }
}
