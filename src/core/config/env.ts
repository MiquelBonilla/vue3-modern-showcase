const FALLBACK_API_BASE_URL = 'http://localhost:3001'

function normalizeBaseUrl(value: string | undefined): string {
  if (typeof value !== 'string') {
    return FALLBACK_API_BASE_URL
  }

  const trimmedValue = value.trim()

  if (!trimmedValue) {
    return FALLBACK_API_BASE_URL
  }

  return trimmedValue.replace(/\/+$/, '')
}

export const API_BASE_URL = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL)
