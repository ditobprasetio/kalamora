import type { Role, SessionUser } from '../data/types'

const SESSION_KEY = 'kalamora-session'

export interface StoredSession {
  user: SessionUser
  token: string
  remember: boolean
}

function isSessionUser(value: unknown): value is SessionUser {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<SessionUser>
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.username === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.role === 'user' || candidate.role === 'admin') &&
    typeof candidate.createdAt === 'string'
  )
}

function parseStored(raw: string | null, remember: boolean): StoredSession | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSession>
    if (typeof parsed.token === 'string' && parsed.token && isSessionUser(parsed.user)) {
      return { user: parsed.user, token: parsed.token, remember }
    }
  } catch {
    // Invalid JSON falls through to cleanup.
  }
  return null
}

function removeSession(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Ignore blocked storage.
  }
}

export function readStoredSession(): StoredSession | null {
  if (typeof window === 'undefined') return null
  let localRaw: string | null
  let sessionRaw: string | null
  try {
    localRaw = window.localStorage.getItem(SESSION_KEY)
    sessionRaw = window.sessionStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }

  const local = parseStored(localRaw, true)
  if (local) return local
  const session = parseStored(sessionRaw, false)
  if (session) return session

  if (localRaw !== null || sessionRaw !== null) {
    // Old mock sessions lacked a token; drop them.
    removeSession()
  }
  return null
}

export function writeSession(
  user: SessionUser,
  token: string,
  remember: boolean,
): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(SESSION_KEY)
    window.sessionStorage.removeItem(SESSION_KEY)
    const target = remember ? window.localStorage : window.sessionStorage
    target.setItem(SESSION_KEY, JSON.stringify({ user, token }))
  } catch {
    // Storage can be blocked; the in-memory session still works.
  }
}

export function clearSession(): void {
  removeSession()
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const localRaw = window.localStorage.getItem(SESSION_KEY)
    const local = parseStored(localRaw, true)
    if (local) return local.token
    const sessionRaw = window.sessionStorage.getItem(SESSION_KEY)
    const session = parseStored(sessionRaw, false)
    return session ? session.token : null
  } catch {
    return null
  }
}

export function toSessionUser(user: {
  id: number
  username: string
  email: string
  role: Role
  createdAt: string
}): SessionUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  }
}
