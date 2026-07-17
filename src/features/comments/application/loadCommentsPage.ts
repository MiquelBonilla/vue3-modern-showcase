import type {
  CommentRecord,
  CommentsPage,
  CommentsQuery,
} from '../domain/comment'
import { fetchCommentsByPostId } from '../infrastructure/commentsApi'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'

export async function loadCommentsPage(
  query: CommentsQuery,
): Promise<CommentsPage> {
  const page = query.page ?? 1
  const perPage = query.perPage ?? 20
  const response = await fetchCommentsByPostId({
    postId: query.postId,
    page,
    perPage,
  })

  const usersDirectory = await resolveUsersDirectory(
    response.items.map((comment) => comment.userId),
  )

  const items: CommentRecord[] = response.items.map((comment) => ({
    id: String(comment.id),
    postId: String(comment.postId),
    userId: String(comment.userId),
    body: comment.body,
    author: usersDirectory.get(String(comment.userId)) ?? null,
    createdAt: comment.createdAt,
  }))

  return {
    items,
    page,
    perPage,
    totalItems: response.totalItems,
    totalPages: response.totalPages,
  }
}
