import type { UserProfile } from '../../../shared/domain/userProfile'

export interface CommentRecord {
  id: string
  postId: string
  userId: string
  body: string
  author: UserProfile | null
  createdAt: string
}

export interface CommentsQuery {
  postId: string
  page?: number
  perPage?: number
}

export interface CommentsPage {
  items: CommentRecord[]
  page: number
  perPage: number
  totalItems: number
  totalPages: number
}

export interface CreateCommentInput {
  postId: string
  userId: string
  body: string
}

export interface UpdateCommentInput {
  commentId: string
  body: string
}
