import { HttpError, requestJson } from '../../../shared/lib/http'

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
  const response = await requestJson<PaginatedResponse<ApiPost>>(
    `/posts?${searchParams.toString()}`,
    { signal: options.signal },
  )
  return normalizeCollectionResponse(response)
}

export function fetchPostsPreview(): Promise<PostsCollectionResponse> {
  return fetchPostsCollection({ page: 1, perPage: 6 })
}

export async function fetchPostById(postId: string): Promise<ApiPost | null> {
  try {
    return await requestJson<ApiPost>(`/posts/${encodeURIComponent(postId)}`)
  }
  catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      return null
    }

    throw error
  }
}
