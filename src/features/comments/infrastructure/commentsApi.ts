import { requestJson } from '../../../shared/lib/http'
import {
  expectApiObject,
  expectIdentifierField,
  expectStringField,
  parseApiPage,
} from '../../../shared/lib/apiContract'

export interface ApiComment {
  id: string | number
  postId: string | number
  userId: string | number
  body: string
  createdAt: string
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

function buildCommentsCollectionQuery(
  params: CommentsCollectionParams,
): string {
  const searchParams = new URLSearchParams({
    postId: params.postId,
    _sort: 'createdAt',
    _page: String(params.page ?? 1),
    _per_page: String(params.perPage ?? 20),
  })

  return `/comments?${searchParams.toString()}`
}

function parseComment(
  value: unknown,
  path = '',
  contract = 'comment',
): ApiComment {
  const object = expectApiObject(value, contract, path)

  return {
    id: expectIdentifierField(object, 'id', contract, path),
    postId: expectIdentifierField(object, 'postId', contract, path),
    userId: expectIdentifierField(object, 'userId', contract, path),
    body: expectStringField(object, 'body', contract, path),
    createdAt: expectStringField(object, 'createdAt', contract, path),
  }
}

function normalizeCollectionResponse(
  response: unknown,
): CommentsCollectionResponse {
  const page = parseApiPage(response, 'comments page', (item, path) =>
    parseComment(item, path, 'comments page'),
  )
  return {
    items: page.data,
    totalItems: page.items,
    totalPages: page.pages,
  }
}

export async function fetchCommentsByPostId(
  params: CommentsCollectionParams,
): Promise<CommentsCollectionResponse> {
  const response = await requestJson(buildCommentsCollectionQuery(params))
  return normalizeCollectionResponse(response)
}

export async function createComment(
  payload: CreateCommentPayload,
): Promise<ApiComment> {
  const response = await requestJson('/comments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })
  return parseComment(response)
}

export async function updateComment(
  commentId: string,
  body: string,
): Promise<ApiComment> {
  const response = await requestJson(
    `/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body }),
    },
  )
  return parseComment(response)
}

export async function deleteComment(commentId: string): Promise<void> {
  const response = await requestJson(
    `/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'DELETE',
    },
  )

  if (response !== null) {
    parseComment(response, '', 'deleted comment')
  }
}
