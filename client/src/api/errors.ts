import { ApiError } from './client'

type FieldKey = 'username' | 'email' | 'password'

interface ValidationDetail {
  field?: string
  message?: string
}

export interface AuthErrorInfo {
  message: string
  fieldErrors?: Partial<Record<FieldKey, string>>
}

function englishForField(field: FieldKey): string {
  if (field === 'username') {
    return 'Username must be 3 to 30 characters using lowercase letters, numbers, dots, underscores, or hyphens.'
  }
  if (field === 'email') return 'Enter a valid email address.'
  return 'Password must be at least 8 characters and include a letter, a number, and a symbol.'
}

function mapFieldErrors(details: unknown): Partial<Record<FieldKey, string>> {
  const fieldErrors: Partial<Record<FieldKey, string>> = {}
  if (!Array.isArray(details)) return fieldErrors
  for (const raw of details as ValidationDetail[]) {
    if (!raw || typeof raw.field !== 'string') continue
    const root = raw.field.split('.')[0]
    if (root === 'username' || root === 'email' || root === 'password') {
      if (!fieldErrors[root]) fieldErrors[root] = englishForField(root)
    }
  }
  return fieldErrors
}

export function toAuthError(
  error: unknown,
  context: 'login' | 'register',
): AuthErrorInfo {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.code === 'INVALID_CREDENTIALS') {
      return { message: 'Incorrect username or password.' }
    }
    if (error.status === 409 || error.code === 'CONFLICT') {
      return {
        message:
          context === 'register'
            ? 'That username or email is already taken. Try another one.'
            : 'This account conflicts with an existing account.',
      }
    }
    if (error.code === 'VALIDATION_ERROR' || error.status === 400) {
      const fieldErrors = mapFieldErrors(error.details)
      return {
        message: 'Please check the highlighted fields and try again.',
        fieldErrors: Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
      }
    }
    if (error.status === 429 || error.code === 'RATE_LIMITED') {
      return { message: 'Too many attempts. Please wait a few minutes and try again.' }
    }
    if (error.status >= 500) {
      return { message: 'The server ran into a problem. Please try again.' }
    }
    if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') {
      return { message: error.message }
    }
    if (error.code === 'CONFIG_ERROR') {
      return { message: error.message }
    }
    return {
      message: context === 'login' ? 'Sign-in failed. Try again.' : 'Sign-up failed. Try again.',
    }
  }
  return {
    message: context === 'login' ? 'Sign-in failed. Try again.' : 'Sign-up failed. Try again.',
  }
}

export type TemplateErrorContext =
  | 'load'
  | 'create'
  | 'update'
  | 'replaceImage'
  | 'delete'
  | 'upload'

export function toTemplateError(
  error: unknown,
  context: TemplateErrorContext,
): string {
  const fallback: Record<TemplateErrorContext, string> = {
    load: 'Could not load templates. Try again.',
    create: 'Could not create the template. Try again.',
    update: 'Could not save the template. Try again.',
    replaceImage: 'Could not replace the template image. Try again.',
    delete: 'Could not delete the template. Try again.',
    upload: 'Could not upload the image. Try again.',
  }
  if (!(error instanceof ApiError)) return fallback[context]
  if (error.code === 'TEMPLATE_NAME_CONFLICT' || error.status === 409) {
    return 'A template with this name already exists.'
  }
  if (error.code === 'TEMPLATE_NOT_FOUND' || error.status === 404) {
    return context === 'delete'
      ? 'This template no longer exists. It may already have been deleted.'
      : 'This template no longer exists.'
  }
  if (error.code === 'TEMPLATE_DIMENSIONS_TOO_LARGE') {
    return 'The image must be 4096 px or smaller on each side.'
  }
  if (error.code === 'FILE_TOO_LARGE' || error.status === 413) {
    return 'The image must be 10 MB or smaller.'
  }
  if (error.status === 422) {
    return 'The image could not be processed. Try another file.'
  }
  if (error.status === 502) {
    return 'The image service is unavailable. Try again in a moment.'
  }
  if (
    error.status === 400 ||
    error.code === 'VALIDATION_ERROR' ||
    error.code === 'INVALID_FILE' ||
    error.code === 'INVALID_FILE_TYPE' ||
    error.code === 'FILE_REQUIRED'
  ) {
    if (context === 'load') return fallback.load
    if (context === 'delete') return fallback.delete
    return 'Check the template name, image, and slots, then try again.'
  }
  if (error.status === 403) {
    return 'You do not have access to manage templates.'
  }
  if (error.status >= 500) {
    return 'The server ran into a problem. Try again.'
  }
  if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') {
    return error.message
  }
  if (error.code === 'CONFIG_ERROR') {
    return error.message
  }
  return fallback[context]
}

export interface PhotoUploadErrorInfo {
  message: string
  templateUnavailable?: boolean
}

export function toPhotoUploadError(error: unknown): PhotoUploadErrorInfo {
  if (error instanceof ApiError) {
    if (error.status === 404 || error.code === 'TEMPLATE_NOT_FOUND') {
      return {
        message: 'Template is no longer available.',
        templateUnavailable: true,
      }
    }
    if (error.status === 413 || error.code === 'FILE_TOO_LARGE') {
      return {
        message: 'The photo is too large to upload (maximum 5 MB). Try again.',
      }
    }
    if (error.code === 'DIMENSION_MISMATCH') {
      return {
        message: 'The photo dimensions do not match this template. Try again.',
      }
    }
    if (error.code === 'TEMPLATE_INACTIVE') {
      return {
        message: 'This template is inactive. Activate it before saving a photo.',
      }
    }
    if (error.status === 422) {
      return {
        message: 'The server could not accept this photo. Check the template and try again.',
      }
    }
    if (error.status === 502) {
      return {
        message: 'The image service is unavailable. Try again in a moment.',
      }
    }
    if (error.status === 401 || error.code === 'UNAUTHORIZED') {
      return { message: 'Your session expired. Sign in again to save your photo.' }
    }
    if (error.status === 403) {
      return { message: 'You do not have access to save photos.' }
    }
    if (error.status === 400) {
      return { message: 'The server could not accept this photo. Try again.' }
    }
    if (error.status >= 500) {
      return { message: 'The server ran into a problem. Please try again.' }
    }
    if (
      error.code === 'NETWORK_ERROR' ||
      error.code === 'TIMEOUT' ||
      error.code === 'CONFIG_ERROR'
    ) {
      return { message: error.message }
    }
    return { message: 'Could not save the photo. Try again.' }
  }
  if (error instanceof Error && error.name === 'PhotoComposeError') {
    return { message: error.message }
  }
  if (error instanceof Error && error.message) {
    return { message: error.message }
  }
  return { message: 'Could not save the photo. Try again.' }
}

export function toPhotoDeleteError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return 'Could not delete this photo. Try again.'
  }
  if (error.status === 401 || error.code === 'UNAUTHORIZED') {
    return 'Your session expired. Sign in again.'
  }
  if (error.status === 403 || error.code === 'FORBIDDEN') {
    return 'You do not have permission to delete this photo.'
  }
  if (error.status === 404) {
    return 'That photo is no longer in your gallery.'
  }
  if (error.status >= 500) {
    return 'The server ran into a problem. Please try again.'
  }
  if (
    error.code === 'NETWORK_ERROR' ||
    error.code === 'TIMEOUT' ||
    error.code === 'CONFIG_ERROR'
  ) {
    return error.message
  }
  return 'Could not delete this photo. Try again.'
}

export type AdminDataContext = 'users' | 'userPhotos' | 'ownPhotos'

export function toAdminDataError(
  error: unknown,
  context: AdminDataContext,
): string {
  const fallback: Record<AdminDataContext, string> = {
    users: 'Could not load users. Try again.',
    userPhotos: 'Could not load this user’s photos. Try again.',
    ownPhotos: 'Could not load your photos. Try again.',
  }
  if (!(error instanceof ApiError)) return fallback[context]
  if (error.status === 401 || error.code === 'UNAUTHORIZED') {
    return 'Your session expired. Sign in again.'
  }
  if (error.status === 403 || error.code === 'FORBIDDEN') {
    return 'You do not have access to this page.'
  }
  if (error.status === 404) {
    return 'The requested data was not found.'
  }
  if (error.status >= 500) {
    return 'The server ran into a problem. Please try again.'
  }
  if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT') {
    return error.message
  }
  if (error.code === 'CONFIG_ERROR') {
    return error.message
  }
  return fallback[context]
}
