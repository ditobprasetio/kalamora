import type { PhotoShot, Template } from '../../data/types'
import { DEFAULT_TRANSFORM } from '../../lib/transform'
import type { SlotPlacement } from './types'

export function buildPreview(
  template: Template,
  placements: Record<string, SlotPlacement>,
  shots: PhotoShot[],
) {
  const previewShots = template.slots.map((slot) => {
    const placement = placements[slot.id]
    if (!placement) return null
    return shots.find((shot) => shot.id === placement.shotId) ?? null
  })

  const previewTransforms = template.slots.map((slot) => {
    const placement = placements[slot.id]
    return placement
      ? {
          offsetX: placement.offsetX,
          offsetY: placement.offsetY,
          scale: placement.scale,
        }
      : DEFAULT_TRANSFORM
  })

  return { previewShots, previewTransforms }
}
