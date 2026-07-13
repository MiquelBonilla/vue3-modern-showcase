import type { CommentRecord, CreateCommentInput, UpdateCommentInput } from '../domain/comment'
import { createComment, deleteComment, updateComment } from '../infrastructure/commentsApi'
import { resolveUsersDirectory } from '../../../shared/lib/usersApi'

function toIsoNow(): string {
  return new Date().toISOString()
}

function normalizeApiId(value: string): string | number {
  const numericValue = Number(value)

  if (Number.isSafeInteger(numericValue) && String(numericValue) === value) {
    return numericValue
  }

  return value
}

export async function createCommentForPost(input: CreateCommentInput): Promise<CommentRecord> {
  const createdComment = await createComment({
    postId: normalizeApiId(input.postId),
    userId: normalizeApiId(input.userId),
    body: input.body,
    createdAt: toIsoNow(),
  })
  let author: CommentRecord['author'] = null

  try {
    const usersDirectory = await resolveUsersDirectory([createdComment.userId])
    author = usersDirectory.get(String(createdComment.userId)) ?? null
  }
  catch {
    author = null
  }

  return {
    id: String(createdComment.id),
    postId: String(createdComment.postId),
    userId: String(createdComment.userId),
    body: createdComment.body,
    author,
    createdAt: createdComment.createdAt,
  }
}

export async function updateCommentBody(input: UpdateCommentInput): Promise<CommentRecord> {
  const updatedComment = await updateComment(input.commentId, input.body)
  let author: CommentRecord['author'] = null

  try {
    const usersDirectory = await resolveUsersDirectory([updatedComment.userId])
    author = usersDirectory.get(String(updatedComment.userId)) ?? null
  }
  catch {
    author = null
  }

  return {
    id: String(updatedComment.id),
    postId: String(updatedComment.postId),
    userId: String(updatedComment.userId),
    body: updatedComment.body,
    author,
    createdAt: updatedComment.createdAt,
  }
}

export async function deleteCommentById(commentId: string): Promise<void> {
  await deleteComment(commentId)
}
