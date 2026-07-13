import { requestJson } from '../../../shared/lib/http'

export interface ApiComment {
  id: string | number
  postId: string | number
  userId: string | number
  body: string
  createdAt: string
}

interface PaginatedResponse<T> {
  pages?: number
  items?: number
  data: T[]
}

export interface CommentsCollectionParams {
  postId: string
  page?: number
  perPage?: number
}

export interface CommentsCollectionResponse {
  items: ApiComment[]
  totalItems: number
  totalPages: number
}

export interface CreateCommentPayload {
  postId: string | number
  userId: string | number
  body: string
  createdAt: string
}

function buildCommentsCollectionQuery(params: CommentsCollectionParams): string {
  const searchParams = new URLSearchParams({
    postId: params.postId,
    _sort: 'createdAt',
    _page: String(params.page ?? 1),
    _per_page: String(params.perPage ?? 20),
  })

  return `/comments?${searchParams.toString()}`
}

function normalizeCollectionResponse(response: PaginatedResponse<ApiComment>): CommentsCollectionResponse {
  return {
    items: response.data,
    totalItems: response.items ?? response.data.length,
    totalPages: response.pages ?? 1,
  }
}

export async function fetchCommentsByPostId(params: CommentsCollectionParams): Promise<CommentsCollectionResponse> {
  const response = await requestJson<PaginatedResponse<ApiComment>>(buildCommentsCollectionQuery(params))
  return normalizeCollectionResponse(response)
}

export function createComment(payload: CreateCommentPayload): Promise<ApiComment> {
  return requestJson<ApiComment>('/comments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
}

export function updateComment(commentId: string, body: string): Promise<ApiComment> {
  return requestJson<ApiComment>(`/comments/${encodeURIComponent(commentId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ body }),
  })
}

export function deleteComment(commentId: string): Promise<ApiComment> {
  return requestJson<ApiComment>(`/comments/${encodeURIComponent(commentId)}`, {
    method: 'DELETE',
  })
}
