import type { UserProfile } from '../../../shared/lib/usersApi'

export interface PostSummary {
  id: string
  title: string
  excerpt: string
  author: UserProfile | null
  tags: string[]
  createdAt: string
}

export interface PostDetail {
  id: string
  title: string
  body: string
  author: UserProfile | null
  tags: string[]
  createdAt: string
}

export interface PostsQuery {
  page?: number
  perPage?: number
  searchTerm?: string
}

export interface PostsPage {
  items: PostSummary[]
  page: number
  perPage: number
  totalItems: number
  totalPages: number
  searchTerm: string
}
