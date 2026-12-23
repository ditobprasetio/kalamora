import type { PhotoShot, Slot, SlotTransform, Template } from '../data/types'
import { canvasToJpegBlob, loadImageElement } from './image'
import { DEFAULT_TRANSFORM } from './transform'

const MAX_PHOTO_BYTES = 5 * 1024 * 1024
const JPEG_QUALITIES = [0.9, 0.8, 0.7]

export class PhotoComposeError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PhotoComposeError'
  }
}

interface ComposePhotoInput {
  template: Template
  shots: Array<PhotoShot | null>
  transforms: SlotTransform[]
}

function drawPhotoInSlot(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  slot: Slot,
  transform: SlotTransform,
  width: number,
  height: number,
) {
  const slotX = (slot.x / 100) * width
  const slotY = (slot.y / 100) * height
  const slotWidth = (slot.w / 100) * width
  const slotHeight = (slot.h / 100) * height
  if (slotWidth <= 0 || slotHeight <= 0) return

  const imageAspect = image.naturalWidth / image.naturalHeight
  const slotAspect = slotWidth / slotHeight
  let baseWidth: number
  let baseHeight: number
  if (imageAspect > slotAspect) {
    baseHeight = slotHeight
    baseWidth = slotHeight * imageAspect
  } else {
    baseWidth = slotWidth
    baseHeight = slotWidth / imageAspect
  }

  const scale = Math.max(1, transform.scale || 1)
  const drawWidth = baseWidth * scale
  const drawHeight = baseHeight * scale
  const centerX = slotX + slotWidth / 2
  const centerY = slotY + slotHeight / 2
  const drawX = centerX + transform.offsetX * slotWidth - drawWidth / 2
  const drawY = centerY + transform.offsetY * slotHeight - drawHeight / 2

  context.save()
  context.beginPath()
  context.rect(slotX, slotY, slotWidth, slotHeight)
  context.clip()
  context.drawImage(image, drawX, drawY, drawWidth, drawHeight)
  context.restore()
}

export async function composePhoto({
  template,
  shots,
  transforms,
}: ComposePhotoInput): Promise<Blob> {
  let background: HTMLImageElement
  try {
    background = await loadImageElement(template.imageUrl, {
      crossOrigin: true,
      failureMessage:
        'Could not load the template background. Check your connection and try again.',
    })
  } catch (error) {
    throw new PhotoComposeError(
      error instanceof Error
        ? error.message
        : 'Could not load the template background. Check your connection and try again.',
    )
  }

  const imageCache = new Map<string, HTMLImageElement>()
  const loadShot = async (shot: PhotoShot): Promise<HTMLImageElement> => {
    const cached = imageCache.get(shot.id)
    if (cached) return cached
    try {
      const image = await loadImageElement(shot.url, {
        failureMessage: 'Could not read one of your photos. Try capturing again.',
      })
      imageCache.set(shot.id, image)
      return image
    } catch (error) {
      throw new PhotoComposeError(
        error instanceof Error
          ? error.message
          : 'Could not read one of your photos. Try capturing again.',
      )
    }
  }

  const slotImages: Array<HTMLImageElement | null> = []
  for (const shot of shots) {
    if (!shot || !shot.blob) {
      slotImages.push(null)
      continue
    }
    slotImages.push(await loadShot(shot))
  }

  const canvas = document.createElement('canvas')
  canvas.width = template.width
  canvas.height = template.height
  const context = canvas.getContext('2d')
  if (!context) {
    throw new PhotoComposeError(
      'Could not prepare the photo canvas on this device.',
    )
  }
  context.fillStyle = '#F0E8D8'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(background, 0, 0, canvas.width, canvas.height)

  template.slots.forEach((slot, index) => {
    const image = slotImages[index]
    if (!image) return
    drawPhotoInSlot(
      context,
      image,
      slot,
      transforms[index] ?? DEFAULT_TRANSFORM,
      canvas.width,
      canvas.height,
    )
  })

  let smallest: Blob | null = null
  for (const quality of JPEG_QUALITIES) {
    let blob: Blob
    try {
      blob = await canvasToJpegBlob(canvas, quality)
    } catch {
      throw new PhotoComposeError(
        'Could not export the finished photo. Try again.',
      )
    }
    smallest = blob
    if (blob.size <= MAX_PHOTO_BYTES) return blob
  }

  if (smallest && smallest.size <= MAX_PHOTO_BYTES) return smallest
  throw new PhotoComposeError(
    'The finished photo is still larger than 5 MB after compression. Try again.',
  )
}
