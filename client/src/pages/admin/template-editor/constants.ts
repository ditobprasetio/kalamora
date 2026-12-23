import type { Slot } from '../../../data/types'

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_IMAGE_DIMENSION = 4096
export const MAX_TEMPLATE_NAME_LENGTH = 60
export const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export function defaultSlots(): Slot[] {
  return [
    { id: 's1', x: 5, y: 8, w: 42, h: 84 },
    { id: 's2', x: 53, y: 8, w: 42, h: 84 },
  ]
}

export function readImageDimensions(
  url: string,
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => {
      if (!image.naturalWidth || !image.naturalHeight) {
        reject(new Error('The image has no usable dimensions.'))
        return
      }
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => reject(new Error('That file is not a valid image.'))
    image.src = url
  })
}
