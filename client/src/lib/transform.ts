import type { Slot, SlotTransform } from '../data/types'

export const PHOTO_ASPECT = 120 / 150
export const MIN_SCALE = 1
export const MAX_SCALE = 3
export const DEFAULT_TRANSFORM: SlotTransform = { offsetX: 0, offsetY: 0, scale: 1 }

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function clampTransform(
  transform: SlotTransform,
  slot: Slot,
  templateWidth: number,
  templateHeight: number,
): SlotTransform {
  const rawScale = Number.isFinite(transform.scale) ? transform.scale : MIN_SCALE
  const scale = clamp(rawScale, MIN_SCALE, MAX_SCALE)
  if (scale <= MIN_SCALE) return { ...DEFAULT_TRANSFORM }

  const slotAspect = (slot.w * templateWidth) / (slot.h * templateHeight)
  const coverWidth = Math.max(1, PHOTO_ASPECT / slotAspect)
  const coverHeight = Math.max(1, slotAspect / PHOTO_ASPECT)
  const maxX = Math.max(0, (coverWidth * scale - 1) / 2)
  const maxY = Math.max(0, (coverHeight * scale - 1) / 2)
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
