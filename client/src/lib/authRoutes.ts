import type { Role } from '../data/types'

export function homePathForRole(role: Role): string {
  return role === 'admin' ? '/admin/templates' : '/templates'
}

function isSafeInternalPath(path: string): boolean {
  if (!path.startsWith('/') || path.startsWith('//')) return false
  if (path.includes('\\')) return false
  for (let index = 0; index < path.length; index += 1) {
    const code = path.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f) return false
  }
  return true
}

export function postLoginPath(role: Role, from?: string | null): string {
  if (role === 'admin') return homePathForRole(role)
  if (
    from &&
    isSafeInternalPath(from) &&
    from !== '/login' &&
    from !== '/register' &&
    !from.startsWith('/admin')
  ) {
    return from
  }
  return homePathForRole(role)
}
