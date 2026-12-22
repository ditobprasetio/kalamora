const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const dayMs = 24 * 60 * 60 * 1000

export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return dateFormatter.format(date)
}

export function daysLeft(expiresAt: string): number {
  const time = new Date(expiresAt).getTime()
  if (Number.isNaN(time)) return 0
  return Math.max(0, Math.ceil((time - Date.now()) / dayMs))
}

export function remainingLabel(expiresAt: string): string {
  const days = daysLeft(expiresAt)
  if (days <= 0) return 'Storage window ended'
  return days === 1 ? '1 day left' : `${days} days left`
}

export function expiresInThirtyDays(from = new Date()): string {
  const expires = new Date(from)
  expires.setDate(expires.getDate() + 30)
  return expires.toISOString()
}

export function safeFileSlug(input: string): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'kalamora'
}
