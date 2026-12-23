import type { Role, Slot } from '../data/types'

export interface ServerUser {
  id: number
  username: string
  email: string
  role: Role
  createdAt: string
}

export interface AuthPayload {
  user: ServerUser
  token: string
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface ServerSlot {
  x: number
  y: number
  w: number
  h: number
}

export interface ServerTemplate {
  id: number
  name: string
  slug: string
  imageUrl: string
  width: number
  height: number
  slots: ServerSlot[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ServerPhoto {
  id: number
  templateId: number | null
  templateName: string
  templateSlug: string
  fileName: string
  imageUrl: string
  downloadUrl: string
  width: number
  height: number
  fileSizeBytes: number
  createdAt: string
  expiresAt: string
}

export interface PhotoOwner {
  id: number
  username: string
  email: string
}

export interface ServerAdminPhoto extends ServerPhoto {
  owner: PhotoOwner
}

export interface TemplateCreateInput {
  name: string
  image: File | Blob
  slots: Slot[]
  imageFileName?: string
}

export interface TemplateUpdateInput {
  name?: string
  slots?: Slot[]
  isActive?: boolean
}

export interface PhotoCreateInput {
  image: File | Blob
  templateId: number
  imageFileName?: string
  clientRequestId: string
}
