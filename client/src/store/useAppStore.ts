import { create } from 'zustand'
import { authApi } from '../api/auth'
import { ApiError } from '../api/client'
import { toAuthError } from '../api/errors'
import type { Role, SessionUser } from '../data/types'
import { queryClient } from '../lib/queryClient'
import {
  clearSession,
  readStoredSession,
  toSessionUser,
  writeSession,
} from '../lib/session'

const MUTE_KEY = 'kalamora-muted'

export type AuthStatus = 'loading' | 'authenticated' | 'guest'

interface AuthResult {
  ok: boolean
  error?: string
  fieldErrors?: Partial<Record<'username' | 'email' | 'password', string>>
  role?: Role
}

interface AppState {
  user: SessionUser | null
  token: string | null
  authStatus: AuthStatus
  remember: boolean
  toast: string | null
  showToast: (message: string) => void
  dismissToast: () => void
  login: (
    username: string,
    password: string,
    remember: boolean,
  ) => Promise<AuthResult>
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<AuthResult>
  logout: () => void
  bootstrap: () => Promise<void>
}

const initialSession = readStoredSession()
let bootstrapPromise: Promise<void> | null = null

export const useAppStore = create<AppState>((set, get) => ({
  user: initialSession?.user ?? null,
  token: initialSession?.token ?? null,
  authStatus: initialSession ? 'loading' : 'guest',
  remember: initialSession?.remember ?? false,
  toast: null,

  showToast: (message) => {
    set({ toast: message })
  },

  dismissToast: () => {
    set({ toast: null })
  },

  login: async (username, password, remember) => {
    const cleanUsername = username.trim().toLowerCase()
    if (!cleanUsername || !password) {
      return { ok: false, error: 'Username and password are required.' }
    }
    try {
      const payload = await authApi.login({
        username: cleanUsername,
        password,
      })
      const sessionUser = toSessionUser(payload.user)
      writeSession(sessionUser, payload.token, remember)
      queryClient.clear()
      set({
        user: sessionUser,
        token: payload.token,
        remember,
        authStatus: 'authenticated',
      })
      return { ok: true, role: sessionUser.role }
    } catch (err) {
      const info = toAuthError(err, 'login')
      return { ok: false, error: info.message, fieldErrors: info.fieldErrors }
    }
  },

  register: async (username, email, password) => {
    const cleanUsername = username.trim().toLowerCase()
    const cleanEmail = email.trim().toLowerCase()
    try {
      const payload = await authApi.register({
        username: cleanUsername,
        email: cleanEmail,
        password,
      })
      const sessionUser = toSessionUser(payload.user)
      writeSession(sessionUser, payload.token, false)
      queryClient.clear()
      set({
        user: sessionUser,
        token: payload.token,
        remember: false,
        authStatus: 'authenticated',
      })
      return { ok: true, role: sessionUser.role }
    } catch (err) {
      const info = toAuthError(err, 'register')
      return { ok: false, error: info.message, fieldErrors: info.fieldErrors }
    }
  },

  logout: () => {
    clearSession()
    queryClient.clear()
    set({
      user: null,
      token: null,
      remember: false,
      authStatus: 'guest',
    })
  },

  bootstrap: async () => {
    const token = get().token
    if (!token) {
      set({ user: null, authStatus: 'guest' })
      return
    }
    if (bootstrapPromise) return bootstrapPromise
    bootstrapPromise = (async () => {
      try {
        const { user } = await authApi.me()
        if (get().token !== token) return
        const sessionUser = toSessionUser(user)
        writeSession(sessionUser, token, get().remember)
        set({ user: sessionUser, authStatus: 'authenticated' })
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession()
          queryClient.clear()
          set({ user: null, token: null, remember: false, authStatus: 'guest' })
        } else {
          const cached = get().user
          if (cached) set({ authStatus: 'authenticated' })
          else set({ user: null, token: null, authStatus: 'guest' })
        }
      } finally {
        bootstrapPromise = null
      }
    })()
    return bootstrapPromise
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
