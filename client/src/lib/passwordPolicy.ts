export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_BYTES = 72

const encoder = new TextEncoder()

export interface PasswordChecks {
  length: boolean
  bytes: boolean
  letter: boolean
  number: boolean
  symbol: boolean
}

export function passwordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= PASSWORD_MIN_LENGTH,
    bytes: encoder.encode(password).length <= PASSWORD_MAX_BYTES,
    letter: /[A-Za-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9\s]/.test(password),
  }
}

export function passwordMeetsPolicy(password: string): boolean {
  const checks = passwordChecks(password)
  return Object.values(checks).every(Boolean)
}

export const PASSWORD_RULES: Array<{
  key: keyof PasswordChecks
  label: string
}> = [
  { key: 'length', label: 'At least 8 characters' },
  { key: 'bytes', label: 'At most 72 bytes (UTF-8)' },
  { key: 'letter', label: 'At least one letter' },
  { key: 'number', label: 'At least one number' },
  { key: 'symbol', label: 'At least one symbol' },
]
