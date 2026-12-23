import { apiFetch } from './client'
import type {
  PaginationMeta,
  PaginationParams,
  ServerAdminPhoto,
  ServerUser,
} from './types'

export interface AdminPhotosParams extends PaginationParams {
  userId?: number
}

export const adminApi = {
  listUsers(params?: PaginationParams) {
    return apiFetch<ServerUser[], PaginationMeta>('/api/admin/users', {
      method: 'GET',
      query: { page: params?.page, limit: params?.limit },
    })
  },

  listPhotos(params?: AdminPhotosParams) {
    return apiFetch<ServerAdminPhoto[], PaginationMeta>('/api/admin/photos', {
      method: 'GET',
      query: {
        page: params?.page,
        limit: params?.limit,
        userId: params?.userId,
      },
    })
  },
}
