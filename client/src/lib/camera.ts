import { canvasToJpegBlob } from './image'

export type Facing = 'front' | 'back'

const MAX_CAPTURE_SIDE = 1280
const CAPTURE_QUALITY = 0.9

export class CameraUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'CameraUnavailableError'
  }
}

export function cameraErrorMessage(error: unknown): string {
  if (error instanceof CameraUnavailableError) return error.message
  const name =
    error instanceof Error || error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Camera access was denied. Allow camera permission in your browser, then try again.'
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No camera was found on this device.'
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'The camera is in use by another app. Close the other app and try again.'
  }
  if (
    name === 'OverconstrainedError' ||
    name === 'ConstraintNotSatisfiedError'
  ) {
    return 'This camera does not support the requested mode. Try again.'
  }
  if (name === 'SecurityError') {
    return 'Camera access is blocked in this browser context.'
  }
  if (name === 'AbortError') {
    return 'Camera access was interrupted. Try again.'
  }
  return 'Could not start the camera. Check your camera and browser permissions, then try again.'
}

export async function requestCameraStream(facing: Facing): Promise<MediaStream> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    throw new CameraUnavailableError(
      'Camera access is not available in this browser. Open the app over HTTPS or localhost and try again.',
    )
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    throw new CameraUnavailableError(
      'Camera access requires a secure connection. Open the app over HTTPS or localhost and try again.',
    )
  }
  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: { ideal: facing === 'front' ? 'user' : 'environment' },
    },
    audio: false,
  })
}

export interface VideoFrameCapture {
  blob: Blob
  width: number
  height: number
}

export async function captureVideoFrame(
  video: HTMLVideoElement,
): Promise<VideoFrameCapture> {
  const sourceWidth = video.videoWidth
  const sourceHeight = video.videoHeight
  if (!sourceWidth || !sourceHeight) {
    throw new Error('Camera preview is not ready. Try again.')
  }
  const scale = Math.min(
    1,
    MAX_CAPTURE_SIDE / Math.max(sourceWidth, sourceHeight),
  )
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Could not capture the camera frame.')
  }
  context.drawImage(video, 0, 0, width, height)
  const blob = await canvasToJpegBlob(canvas, CAPTURE_QUALITY)
  return { blob, width, height }
}
