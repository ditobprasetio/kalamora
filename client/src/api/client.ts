import { getStoredToken } from '../lib/session'

export interface ApiEnvelope<T, M = undefined> {
  data: T
  meta?: M
}

export interface ApiErrorBody {
  error?: {
    code?: string
    message?: string
    details?: unknown
  }
}

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type QueryValue = string | number | boolean | undefined | null

export interface ApiRequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  body?: BodyInit | Record<string, unknown> | null
  headers?: Record<string, string>
  query?: Record<string, QueryValue>
  token?: string | null
  skipAuth?: boolean
  skipUnauthorizedHandler?: boolean
  timeoutMs?: number
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

function resolveBaseUrl(): string {
  const baseUrl = import.meta.env.VITE_API_URL?.trim()
  if (!baseUrl) {
    throw new ApiError(
      0,
      'CONFIG_ERROR',
      'API URL is not configured. Set VITE_API_URL in client/.env.local.',
    )
  }
  return baseUrl.replace(/\/+$/, '')
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const base = resolveBaseUrl()
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${base}${normalizedPath}`)
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value))
      }
    }
  }
  return url.toString()
}

function isFormData(value: unknown): value is FormData {
  return typeof FormData !== 'undefined' && value instanceof FormData
}

function isPlainBodyObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || isFormData(value)) return false
  if (value instanceof Blob || value instanceof ArrayBuffer) return false
  if (ArrayBuffer.isView(value)) return false
  if (typeof URLSearchParams !== 'undefined' && value instanceof URLSearchParams) {
    return false
  }
  return true
}

export async function apiFetch<T, M = undefined>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiEnvelope<T, M>> {
  const {
    body,
    headers: providedHeaders,
    query,
    token,
    skipAuth = false,
    skipUnauthorizedHandler = false,
    timeoutMs = 20000,
    signal: providedSignal,
    ...rest
  } = options

  let url: string
  try {
    url = buildUrl(path, query)
  } catch (err) {
    if (err instanceof ApiError) throw err
    throw new ApiError(0, 'CONFIG_ERROR', 'API URL is not valid.')
  }

  const headers = new Headers(providedHeaders)
  if (token || !skipAuth) {
    const authToken = token === undefined ? getStoredToken() : token
    if (authToken) headers.set('Authorization', `Bearer ${authToken}`)
  }
  if (body !== undefined && body !== null && !isFormData(body)) {
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  }

  let payload: BodyInit | undefined
  if (body !== undefined && body !== null) {
    if (isPlainBodyObject(body)) {
      payload = JSON.stringify(body)
    } else {
      payload = body as BodyInit
    }
  }

  const controller = new AbortController()
  let timedOut = false
  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const handleProvidedAbort = () => controller.abort()
  if (providedSignal) {
    if (providedSignal.aborted) controller.abort()
    else providedSignal.addEventListener('abort', handleProvidedAbort, { once: true })
  }

  const toAbortError = (): ApiError =>
    timedOut
      ? new ApiError(0, 'TIMEOUT', 'The request timed out. Please try again.')
      : new ApiError(0, 'ABORTED', 'The request was cancelled.')

  const isAbortFailure = (err: unknown): boolean =>
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError') ||
    controller.signal.aborted

  try {
    let response: Response
    try {
      response = await fetch(url, {
        ...rest,
        headers,
        body: payload,
        signal: controller.signal,
      })
    } catch (err) {
      if (isAbortFailure(err)) throw toAbortError()
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'Cannot reach the server. Check your connection and try again.',
      )
    }

    if (response.status === 204) {
      return { data: undefined as T }
    }

    let parsed: unknown = null
    const contentType = response.headers.get('content-type') ?? ''
    try {
      if (contentType.includes('application/json')) {
        try {
          parsed = await response.json()
        } catch (err) {
          if (isAbortFailure(err)) throw err
          parsed = null
        }
      } else {
        const text = await response.text()
        if (text) {
          try {
            parsed = JSON.parse(text)
          } catch {
            parsed = null
          }
        }
      }
    } catch (err) {
      if (isAbortFailure(err)) throw toAbortError()
      parsed = null
    }

    if (!response.ok) {
      const bodyError = (parsed as ApiErrorBody | null)?.error
      const code = bodyError?.code ?? `HTTP_${response.status}`
      const message =
        bodyError?.message ??
        (response.status >= 500
          ? 'The server ran into a problem. Please try again.'
          : `Request failed (${response.status}).`)
      const error = new ApiError(response.status, code, message, bodyError?.details)
      if (response.status === 401 && !skipUnauthorizedHandler) {
        unauthorizedHandler?.()
      }
      throw error
    }

    if (!parsed || typeof parsed !== 'object') {
      return { data: undefined as T }
    }
    const envelope = parsed as ApiEnvelope<T, M>
    return { data: envelope.data, meta: envelope.meta }
  } finally {
    window.clearTimeout(timer)
    if (providedSignal) {
      providedSignal.removeEventListener('abort', handleProvidedAbort)
    }
  }
}
