import { requestJson } from '../../../shared/lib/http'

export function fetchPostsPreview() {
  return requestJson('/posts?_sort=-createdAt&_page=1&_per_page=6')
}
