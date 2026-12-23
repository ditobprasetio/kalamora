import { apiFetch } from './client'
import type { AuthPayload, ServerUser } from './types'

export interface RegisterInput {
  username: string
  email: string
  password: string
}

export interface LoginInput {
  username: string
  password: string
}

export const authApi = {
  register(input: RegisterInput) {
    return apiFetch<AuthPayload>('/api/auth/register', {
      method: 'POST',
      body: { ...input },
      skipAuth: true,
      skipUnauthorizedHandler: true,
    }).then((response) => response.data)
  },

  login(input: LoginInput) {
    return apiFetch<AuthPayload>('/api/auth/login', {
      method: 'POST',
      body: { ...input },
      skipAuth: true,
      skipUnauthorizedHandler: true,
    }).then((response) => response.data)
  },

  me() {
    return apiFetch<{ user: ServerUser }>('/api/auth/me', {
      method: 'GET',
      skipUnauthorizedHandler: true,
    }).then((response) => response.data)
  },
}
