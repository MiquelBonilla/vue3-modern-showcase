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
  data: T[]
}

export function fetchPostsPreview(): Promise<PaginatedResponse<ApiPost>> {
  return requestJson<PaginatedResponse<ApiPost>>('/posts?_sort=-createdAt&_page=1&_per_page=6')
}
