export type Role = 'user' | 'admin'

export interface SlotTransform {
  offsetX: number
  offsetY: number
  scale: number
}

export interface UserRecord {
  username: string
  email: string
  role: Role
  joinedAt: string
}

export interface SessionUser {
  username: string
  email: string
  role: Role
}

export interface Slot {
  id: string
  x: number
  y: number
  w: number
  h: number
}

export interface Template {
  id: string
  name: string
  /** Uploaded template image as a local data URL. */
  image: string
  width: number
  height: number
  active: boolean
  slots: Slot[]
}

export interface DummyShot {
  id: string
  seed: number
  index: number
}

export interface GalleryPhoto {
  id: string
  owner: string
  templateId?: string | null
  templateName: string
  templateSlug: string
  image: string
  width: number
  height: number
  slots: Slot[]
  shots: Array<DummyShot | null>
  transforms: SlotTransform[]
  createdAt: string
  expiresAt: string
}

export interface TemplateDraft {
  id?: string
  name: string
  image: string
  width: number
  height: number
  active: boolean
  slots: Slot[]
}
