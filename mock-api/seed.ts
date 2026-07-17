export interface MockUser {
  id: string
  name: string
  email: string
  avatar: string
}

export interface DemoCredential {
  userId: string
  username: string
  password: string
}

export interface MockPost {
  id: string
  userId: number
  title: string
  body: string
  tags: string[]
  createdAt: string
}

export interface MockComment {
  id: string
  postId: number
  userId: number
  body: string
  createdAt: string
}

export interface MockDatabase {
  users: MockUser[]
  posts: MockPost[]
  comments: MockComment[]
}

const users: MockUser[] = [
  {
    id: '1',
    name: 'alice',
    email: 'alice@example.com',
    avatar: 'https://api.dicebear.com/9.x/thumbs/svg?seed=alice',
  },
  {
    id: '2',
    name: 'bruno',
    email: 'bruno@example.com',
    avatar: 'https://api.dicebear.com/9.x/thumbs/svg?seed=bruno',
  },
  {
    id: '3',
    name: 'carla',
    email: 'carla@example.com',
    avatar: 'https://api.dicebear.com/9.x/thumbs/svg?seed=carla',
  },
  {
    id: '4',
    name: 'diego',
    email: 'diego@example.com',
    avatar: 'https://api.dicebear.com/9.x/thumbs/svg?seed=diego',
  },
]

export const demoCredentials: readonly DemoCredential[] = [
  { userId: '1', username: 'alice', password: 'alice123' },
  { userId: '2', username: 'bruno', password: 'bruno123' },
  { userId: '3', username: 'carla', password: 'carla123' },
  { userId: '4', username: 'diego', password: 'diego123' },
]

const tags = [
  'angular',
  'signals',
  'testing',
  'performance',
  'routing',
  'i18n',
  'forms',
  'tailwind',
  'zoneless',
  'architecture',
]

const pad = (value: number) => String(value).padStart(2, '0')

const posts: MockPost[] = Array.from({ length: 40 }, (_, index) => {
  const id = index + 1

  return {
    id: String(id),
    userId: (index % users.length) + 1,
    title: `Post ${id}: practical Angular topic ${id}`,
    body: `This is the body for post ${id}. It contains enough text to validate filtering by title and content, ownership rules, editing flows and realistic list rendering in the technical challenge.`,
    tags: [tags[index % tags.length], tags[(index + 3) % tags.length]],
    createdAt: `2026-01-${pad((id % 28) + 1)}T09:${pad(id % 60)}:00.000Z`,
  }
})

const comments: MockComment[] = Array.from({ length: 200 }, (_, index) => {
  const id = index + 1
  const postId = (index % posts.length) + 1

  return {
    id: String(id),
    postId,
    userId: ((index + 1) % users.length) + 1,
    body: `Comment ${id} for post ${postId}. This message is long enough to validate rendering, ownership checks, deferred loading and edit or delete flows.`,
    createdAt: `2026-02-${pad((id % 28) + 1)}T10:${pad(id % 60)}:00.000Z`,
  }
})

export const mockDatabaseSeed: MockDatabase = {
  users,
  posts,
  comments,
}
