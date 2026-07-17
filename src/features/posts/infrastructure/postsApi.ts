import { HttpError, requestJson } from '../../../shared/lib/http'
import {
  expectApiArray,
  expectApiObject,
  expectIdentifierField,
  expectStringArrayField,
  expectStringField,
  parseApiPage,
} from '../../../shared/lib/apiContract'

export interface ApiPost {
  id: string | number
  userId: string | number
  title: string
  body: string
  tags: string[]
  createdAt: string
}

export interface PostsCollectionParams {
  page?: number
  perPage?: number
}

export interface PostsCollectionResponse {
  items: ApiPost[]
  totalItems: number
  totalPages: number
}

export interface SearchPostsPageOptions {
  signal?: AbortSignal
}

function buildPostsCollectionQuery(params: PostsCollectionParams = {}): string {
  const searchParams = new URLSearchParams({
    _sort: '-createdAt',
    _page: String(params.page ?? 1),
    _per_page: String(params.perPage ?? 10),
  })

  return `/posts?${searchParams.toString()}`
}

function parsePost(value: unknown, path = '', contract = 'post'): ApiPost {
  const object = expectApiObject(value, contract, path)

  return {
    id: expectIdentifierField(object, 'id', contract, path),
    userId: expectIdentifierField(object, 'userId', contract, path),
    title: expectStringField(object, 'title', contract, path),
    body: expectStringField(object, 'body', contract, path),
    tags: expectStringArrayField(object, 'tags', contract, path),
    createdAt: expectStringField(object, 'createdAt', contract, path),
  }
}

function normalizeCollectionResponse(
  response: unknown,
): PostsCollectionResponse {
  const page = parseApiPage(response, 'posts page', (item, path) =>
    parsePost(item, path, 'posts page'),
  )
  return {
    items: page.data,
    totalItems: page.items,
    totalPages: page.pages,
  }
}

export async function fetchPostsCollection(
  params: PostsCollectionParams = {},
): Promise<PostsCollectionResponse> {
  const response = await requestJson(buildPostsCollectionQuery(params))
  return normalizeCollectionResponse(response)
}

export async function fetchAllPosts(): Promise<ApiPost[]> {
  const response = await requestJson('/posts?_sort=-createdAt')
  return expectApiArray(response, 'posts collection').map((item, index) =>
    parsePost(item, `[${index}]`, 'posts collection'),
  )
}

export async function searchPostsPage(
  searchTerm: string,
  page: number,
  perPage: number,
  options: SearchPostsPageOptions = {},
): Promise<PostsCollectionResponse> {
  const where = {
    or: [
      { title: { contains: searchTerm.trim() } },
      { body: { contains: searchTerm.trim() } },
    ],
  }
  const searchParams = new URLSearchParams({
    _where: JSON.stringify(where),
    _page: String(page),
    _per_page: String(perPage),
  })
  const response = await requestJson(`/posts?${searchParams.toString()}`, {
    signal: options.signal,
  })
  return normalizeCollectionResponse(response)
}

export function fetchPostsPreview(): Promise<PostsCollectionResponse> {
  return fetchPostsCollection({ page: 1, perPage: 6 })
}

export async function fetchPostById(postId: string): Promise<ApiPost | null> {
  try {
    const response = await requestJson(`/posts/${encodeURIComponent(postId)}`)
    return parsePost(response)
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      return null
    }

    throw error
  }
}
