import type { CommentRecord, CreateCommentInput, UpdateCommentInput } from '../domain/comment'
import { createComment, deleteComment, updateComment } from '../infrastructure/commentsApi'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'

function toIsoNow(): string {
  return new Date().toISOString()
}

export async function createCommentForPost(input: CreateCommentInput): Promise<CommentRecord> {
  const createdComment = await createComment({
    postId: input.postId,
    userId: input.userId,
    body: input.body,
    createdAt: toIsoNow(),
  })

  const usersDirectory = await resolveUsersDirectory([createdComment.userId])

  return {
    id: String(createdComment.id),
    postId: String(createdComment.postId),
    body: createdComment.body,
    author: usersDirectory.get(String(createdComment.userId)) ?? null,
    createdAt: createdComment.createdAt,
  }
}

export async function updateCommentBody(input: UpdateCommentInput): Promise<CommentRecord> {
  const updatedComment = await updateComment(input.commentId, input.body)
  const usersDirectory = await resolveUsersDirectory([updatedComment.userId])

  return {
    id: String(updatedComment.id),
    postId: String(updatedComment.postId),
    body: updatedComment.body,
    author: usersDirectory.get(String(updatedComment.userId)) ?? null,
    createdAt: updatedComment.createdAt,
  }
}

export async function deleteCommentById(commentId: string): Promise<void> {
  await deleteComment(commentId)
}
