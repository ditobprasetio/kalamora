import { create } from 'zustand'
import { DEMO_PASSWORD, SEED_USERS } from '../data/seed'
import type {
  GalleryPhoto,
  SessionUser,
  SlotTransform,
  Template,
  TemplateDraft,
  UserRecord,
} from '../data/types'
import { safeFileSlug } from '../lib/format'

const SESSION_KEY = 'kalamora-session'
const MUTE_KEY = 'kalamora-muted'

interface StoredSession {
  user: SessionUser
  remember: boolean
}

function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null
  try {
    const localRaw = window.localStorage.getItem(SESSION_KEY)
    if (localRaw) {
      const parsed = JSON.parse(localRaw) as SessionUser
      if (parsed?.username && parsed?.role) {
        return { user: parsed, remember: true }
      }
    }
    const sessionRaw = window.sessionStorage.getItem(SESSION_KEY)
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw) as SessionUser
      if (parsed?.username && parsed?.role) {
        return { user: parsed, remember: false }
      }
    }
  } catch {
    return null
  }
  return null
}

function writeSession(user: SessionUser, remember: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    const target = remember ? window.localStorage : window.sessionStorage
    target.setItem(SESSION_KEY, JSON.stringify(user))
  } catch {
    // Storage can be blocked; the in-memory session still works.
  }
}

function clearSession(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Ignore blocked storage.
  }
}

interface Account {
  password: string
}

interface AuthResult {
  ok: boolean
  error?: string
  role?: 'user' | 'admin'
}

interface NewPhotoInput {
  template: Template
  shots: Array<{ id: string; seed: number; index: number } | null>
  transforms: SlotTransform[]
}

interface AppState {
  user: SessionUser | null
  remember: boolean
  users: UserRecord[]
  accounts: Record<string, Account>
  templates: Template[]
  photos: GalleryPhoto[]
  toast: string | null
  showToast: (message: string) => void
  dismissToast: () => void
  login: (username: string, password: string, remember: boolean) => AuthResult
  register: (username: string, email: string, password: string) => AuthResult
  logout: () => void
  saveTemplate: (draft: TemplateDraft) => Template
  deleteTemplate: (id: string) => void
  addPhoto: (input: NewPhotoInput) => GalleryPhoto | null
  deletePhoto: (id: string) => void
}

const initialSession = readStoredSession()

const initialAccounts: Record<string, Account> = {
  rani: { password: DEMO_PASSWORD },
  admin: { password: DEMO_PASSWORD },
}

export const useAppStore = create<AppState>((set, get) => ({
  user: initialSession?.user ?? null,
  remember: initialSession?.remember ?? false,
  users: SEED_USERS.map((user) => ({ ...user })),
  accounts: initialAccounts,
  templates: [],
  photos: [],
  toast: null,

  showToast: (message) => {
    set({ toast: message })
  },

  dismissToast: () => {
    set({ toast: null })
  },

  login: (username, password, remember) => {
    const key = username.trim().toLowerCase()
    if (!key || !password) {
      return { ok: false, error: 'Username and password are required.' }
    }
    const account = get().accounts[key]
    const userRecord = get().users.find((item) => item.username.toLowerCase() === key)
    if (!account || !userRecord || account.password !== password) {
      return { ok: false, error: 'Incorrect username or password.' }
    }
    const sessionUser: SessionUser = {
      username: userRecord.username,
      email: userRecord.email,
      role: userRecord.role,
    }
    writeSession(sessionUser, remember)
    set({ user: sessionUser, remember })
    return { ok: true, role: sessionUser.role }
  },

  register: (username, email, password) => {
    const cleanUsername = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()
    const users = get().users
    if (users.some((item) => item.username.toLowerCase() === cleanUsername)) {
      return { ok: false, error: 'Username is already taken. Try another one.' }
    }
    const newUser: UserRecord = {
      username: cleanUsername,
      email: cleanEmail,
      role: 'user',
      joinedAt: new Date().toISOString().slice(0, 10),
    }
    const sessionUser: SessionUser = {
      username: newUser.username,
      email: newUser.email,
      role: newUser.role,
    }
    writeSession(sessionUser, false)
    set((state) => ({
      users: [...state.users, newUser],
      accounts: {
        ...state.accounts,
        [cleanUsername]: { password },
      },
      user: sessionUser,
      remember: false,
    }))
    return { ok: true, role: 'user' }
  },

  logout: () => {
    clearSession()
    set({ user: null, remember: false })
  },

  saveTemplate: (draft) => {
    const existing = draft.id
      ? get().templates.find((item) => item.id === draft.id)
      : undefined
    const saved: Template = {
      id: existing?.id ?? draft.id ?? `t-${Date.now().toString(36)}`,
      name: draft.name.trim(),
      image: draft.image,
      width: draft.width,
      height: draft.height,
      active: draft.active,
      slots: draft.slots.map((slot, index) => ({
        ...slot,
        id: slot.id || `s-${Date.now().toString(36)}-${index + 1}`,
      })),
    }
    if (existing) {
      set((state) => ({
        templates: state.templates.map((item) =>
          item.id === saved.id ? saved : item,
        ),
      }))
    } else {
      set((state) => ({ templates: [...state.templates, saved] }))
    }
    return saved
  },

  deleteTemplate: (id) => {
    set((state) => ({
      templates: state.templates.filter((template) => template.id !== id),
      photos: state.photos.map((photo) =>
        photo.templateId === id ? { ...photo, templateId: null } : photo,
      ),
    }))
  },

  addPhoto: ({ template, shots, transforms }) => {
    const user = get().user
    if (!user) return null
    const createdAt = new Date()
    const expires = new Date(createdAt)
    expires.setDate(expires.getDate() + 30)
    const photo: GalleryPhoto = {
      id: `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      owner: user.username,
      templateId: template.id,
      templateName: template.name,
      templateSlug: safeFileSlug(template.name),
      image: template.image,
      width: template.width,
      height: template.height,
      slots: template.slots.map((slot) => ({ ...slot })),
      shots: shots.map((shot, index) =>
        shot
          ? {
              id: `${shot.id}-${index + 1}`,
              seed: shot.seed,
              index: shot.index,
            }
          : null,
      ),
      transforms: template.slots.map((_, index) => {
        const transform = transforms[index]
        return transform
          ? {
              offsetX: transform.offsetX,
              offsetY: transform.offsetY,
              scale: transform.scale,
            }
          : { offsetX: 0, offsetY: 0, scale: 1 }
      }),
      createdAt: createdAt.toISOString(),
      expiresAt: expires.toISOString(),
    }
    set((state) => ({ photos: [photo, ...state.photos] }))
    return photo
  },

  deletePhoto: (id) => {
    set((state) => ({ photos: state.photos.filter((photo) => photo.id !== id) }))
  },
}))

export function readMutedPreference(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

export function writeMutedPreference(muted: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
  } catch {
    // Ignore blocked storage.
  }
}
