export type Role = 'user' | 'admin'

export interface SlotTransform {
  offsetX: number
  offsetY: number
  scale: number
}

export interface SessionUser {
  id: number
  username: string
  email: string
  role: Role
  createdAt: string
}

export interface Slot {
  id: string
  x: number
  y: number
  w: number
  h: number
}

export interface Template {
  id: number
  name: string
  slug: string
  imageUrl: string
  width: number
  height: number
  isActive: boolean
  slots: Slot[]
  createdAt: string
  updatedAt: string
}

export interface PhotoShot {
  id: string
  index: number
  blob: Blob
  url: string
  width: number
  height: number
}

