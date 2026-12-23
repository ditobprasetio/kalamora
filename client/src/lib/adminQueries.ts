import { adminApi } from '../api/admin'
import { photosApi } from '../api/photos'
import type { ServerAdminPhoto, ServerPhoto, ServerUser } from '../api/types'
import { fetchAllPages } from './pagination'

export interface AdminUsersResult {
  users: ServerUser[]
  total: number
  truncated: boolean
}

export interface AdminPhotosResult {
  photos: ServerAdminPhoto[]
  total: number
}

export interface OwnPhotosResult {
  photos: ServerPhoto[]
  total: number
}

export async function fetchAdminUsers(): Promise<AdminUsersResult> {
  const { items, total, truncated } = await fetchAllPages((page, limit) =>
    adminApi.listUsers({ page, limit }),
  )
  return { users: items, total, truncated }
}

export async function fetchAdminUserPhotos(
  userId: number,
): Promise<AdminPhotosResult> {
  const { items, total } = await fetchAllPages((page, limit) =>
    adminApi.listPhotos({ page, limit, userId }),
  )
  return { photos: items, total }
}

export async function fetchOwnPhotos(): Promise<OwnPhotosResult> {
  const { items, total } = await fetchAllPages((page, limit) =>
    photosApi.list({ page, limit }),
  )
  return { photos: items, total }
}
