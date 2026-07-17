import { API_BASE_URL } from './env'

export const apiConfig = Object.freeze({
  baseUrl: API_BASE_URL,
  requestTimeoutMs: 10_000,
  defaultHeaders: {
    Accept: 'application/json',
  },
})

export function buildApiUrl(path = ''): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return new URL(normalizedPath, `${apiConfig.baseUrl}/`).toString()
}
