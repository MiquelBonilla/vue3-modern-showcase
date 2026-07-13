import { requestJson } from '../../../shared/lib/http'

export interface ApiPost {
  id: string | number
  userId: string | number
  title: string
  body: string
  tags: string[]
  createdAt: string
}

interface PaginatedResponse<T> {
  first?: number | null
  prev?: number | null
  next?: number | null
  last?: number | null
  pages?: number
  items?: number
  data: T[]
}

export interface PostsCollectionParams {
  page?: number
  perPage?: number
  searchTerm?: string
}

export interface PostsCollectionResponse {
  items: ApiPost[]
  totalItems: number
  totalPages: number
}

function buildPostsCollectionQuery(params: PostsCollectionParams = {}): string {
  const searchParams = new URLSearchParams({
    _sort: '-createdAt',
    _page: String(params.page ?? 1),
    _per_page: String(params.perPage ?? 10),
  })

  const normalizedSearchTerm = params.searchTerm?.trim()

  if (normalizedSearchTerm) {
    searchParams.set('q', normalizedSearchTerm)
  }

  return `/posts?${searchParams.toString()}`
}

function normalizeCollectionResponse(response: PaginatedResponse<ApiPost>): PostsCollectionResponse {
  return {
    items: response.data,
    totalItems: response.items ?? response.data.length,
    totalPages: response.pages ?? 1,
  }
}

export async function fetchPostsCollection(params: PostsCollectionParams = {}): Promise<PostsCollectionResponse> {
  const response = await requestJson<PaginatedResponse<ApiPost>>(buildPostsCollectionQuery(params))
  return normalizeCollectionResponse(response)
}

export function fetchAllPosts(): Promise<ApiPost[]> {
  return requestJson<ApiPost[]>('/posts?_sort=-createdAt')
}

export function fetchPostsPreview(): Promise<PostsCollectionResponse> {
  return fetchPostsCollection({ page: 1, perPage: 6 })
}

export async function fetchPostById(postId: string): Promise<ApiPost | null> {
  const posts = await requestJson<ApiPost[]>(`/posts?id=${encodeURIComponent(postId)}`)
  return posts[0] ?? null
}
