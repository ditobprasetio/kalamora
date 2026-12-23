import { safeDownloadUrl } from './url'

export const DOWNLOAD_LINK_UNAVAILABLE = 'This download link is not available.'
export const DOWNLOAD_FAILED = 'Could not download the photo. Please try again.'

function downloadFileName(fileName: string | undefined | null): string {
  const trimmed = typeof fileName === 'string' ? fileName.trim() : ''
  const base = trimmed.split(/[\\/]/).pop() ?? ''
  return base || 'kalamora-photo.jpg'
}

export async function downloadPhotoFile(
  url: string,
  fileName?: string | null,
): Promise<void> {
  const safeUrl = safeDownloadUrl(url)
  if (!safeUrl) {
    throw new Error(DOWNLOAD_LINK_UNAVAILABLE)
  }

  let blob: Blob
  try {
    const response = await fetch(safeUrl, {
      method: 'GET',
      credentials: 'omit',
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    blob = await response.blob()
  } catch {
    throw new Error(DOWNLOAD_FAILED)
  }

  let objectUrl: string
  try {
    objectUrl = URL.createObjectURL(blob)
  } catch {
    throw new Error(DOWNLOAD_FAILED)
  }

  try {
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = downloadFileName(fileName)
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } catch {
    throw new Error(DOWNLOAD_FAILED)
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}
