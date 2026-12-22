import type { UserRecord } from './types'

export const DEMO_PASSWORD = 'kalamora123'

export const SEED_USERS: UserRecord[] = [
  {
    username: 'rani',
    email: 'rani@example.com',
    role: 'user',
    joinedAt: '2026-08-14',
  },
  {
    username: 'admin',
    email: 'admin@kalamora.id',
    role: 'admin',
    joinedAt: '2026-07-01',
  },
  {
    username: 'sekar',
    email: 'sekar@example.com',
    role: 'user',
    joinedAt: '2026-09-03',
  },
  {
    username: 'dimas',
    email: 'dimas@example.com',
    role: 'user',
    joinedAt: '2026-10-21',
  },
]
