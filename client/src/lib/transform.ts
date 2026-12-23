import type { Slot, SlotTransform } from '../data/types'

export const PHOTO_ASPECT = 120 / 150
export const MIN_SCALE = 1
export const MAX_SCALE = 3
export const DEFAULT_TRANSFORM: SlotTransform = { offsetX: 0, offsetY: 0, scale: 1 }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeAspect(photoAspect: number | undefined): number {
  return photoAspect && Number.isFinite(photoAspect) && photoAspect > 0
    ? photoAspect
    : PHOTO_ASPECT
}

export interface CoverSize {
  width: number
  height: number
}

export function coverSizeFor(
  slot: Slot,
  templateWidth: number,
  templateHeight: number,
  photoAspect: number = PHOTO_ASPECT,
): CoverSize {
  const aspect = normalizeAspect(photoAspect)
  const slotAspect = (slot.w * templateWidth) / (slot.h * templateHeight)
  const safeSlotAspect =
    Number.isFinite(slotAspect) && slotAspect > 0 ? slotAspect : 1
  return {
    width: Math.max(1, aspect / safeSlotAspect),
    height: Math.max(1, safeSlotAspect / aspect),
  }
}

export function clampTransform(
  transform: SlotTransform,
  slot: Slot,
  templateWidth: number,
  templateHeight: number,
  photoAspect: number = PHOTO_ASPECT,
): SlotTransform {
  const rawScale = Number.isFinite(transform.scale) ? transform.scale : MIN_SCALE
  const scale = clamp(rawScale, MIN_SCALE, MAX_SCALE)

  const cover = coverSizeFor(slot, templateWidth, templateHeight, photoAspect)
  const maxX = Math.max(0, (cover.width * scale - 1) / 2)
  const maxY = Math.max(0, (cover.height * scale - 1) / 2)
  const rawX = Number.isFinite(transform.offsetX) ? transform.offsetX : 0
  const rawY = Number.isFinite(transform.offsetY) ? transform.offsetY : 0

  return {
    offsetX: clamp(rawX, -maxX, maxX),
    offsetY: clamp(rawY, -maxY, maxY),
    scale,
  }
}

export function transformCss(transform: SlotTransform): string {
  return `translate(${transform.offsetX * 100}%, ${transform.offsetY * 100}%) scale(${transform.scale})`
}
