import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError) {
    if (error.status >= 400 && error.status < 500) return false
    if (error.code === 'CONFIG_ERROR' || error.code === 'ABORTED') return false
  }
  return failureCount < 2
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})

export const queryKeys = {
  templates: {
    active: ['templates', 'active'] as const,
  },
  photos: {
    own: ['photos', 'own'] as const,
  },
  admin: {
    templates: ['admin', 'templates'] as const,
    users: ['admin', 'users'] as const,
    photos: ['admin', 'photos'] as const,
    userPhotos: (userId: number) =>
      ['admin', 'photos', 'user', userId] as const,
  },
}
