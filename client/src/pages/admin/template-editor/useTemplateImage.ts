import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { Template } from '../../../data/types'
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_DIMENSION,
  readImageDimensions,
} from './constants'

interface UseTemplateImageOptions {
  template?: Template
  blocked: boolean
  onClearError: () => void
  onToast: (message: string) => void
}

export function useTemplateImage({
  template,
  blocked,
  onClearError,
  onToast,
}: UseTemplateImageOptions) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const [width, setWidth] = useState(template?.width ?? 900)
  const [height, setHeight] = useState(template?.height ?? 1200)
  const [uploadError, setUploadError] = useState('')
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    previewUrlRef.current = previewUrl
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  const image = previewUrl ?? template?.imageUrl ?? undefined
  const hasImage = Boolean(image)

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploading || blocked) return
    setUploadError('')
    onClearError()
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError('Choose a PNG, JPEG, or WebP image.')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('The image must be 10 MB or smaller.')
      return
    }
    setUploading(true)
    const nextUrl = URL.createObjectURL(file)
    try {
      const result = await readImageDimensions(nextUrl)
      if (
        result.width > MAX_IMAGE_DIMENSION ||
        result.height > MAX_IMAGE_DIMENSION
      ) {
        URL.revokeObjectURL(nextUrl)
        setUploadError('The image must be 4096 px or smaller on each side.')
        return
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(nextUrl)
      setSelectedFile(file)
      setWidth(result.width)
      setHeight(result.height)
      onToast('Template image ready.')
    } catch {
      URL.revokeObjectURL(nextUrl)
      setUploadError('That file could not be loaded as an image.')
    } finally {
      setUploading(false)
    }
  }

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(null)
    setSelectedFile(null)
    setUploadError('')
    setWidth(template?.width ?? 900)
    setHeight(template?.height ?? 1200)
  }

  return {
    selectedFile,
    previewUrl,
    width,
    height,
    uploading,
    uploadError,
    image,
    hasImage,
    handleUpload,
    removeImage,
  }
}
