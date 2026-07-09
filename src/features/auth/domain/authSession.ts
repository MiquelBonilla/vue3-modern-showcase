export interface LoginCredentials {
  username: string
  password: string
}

export interface AuthUser {
  id: string
  username: string
  email: string
  avatar: string
}

export interface AuthSession {
  token: string
  user: AuthUser
  issuedAt: string
  expiresAt: string
}
