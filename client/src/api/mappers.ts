import type { Slot, Template } from '../data/types'
import type { ServerSlot, ServerTemplate } from './types'

export function mapServerTemplate(template: ServerTemplate): Template {
  return {
    id: template.id,
    name: template.name,
    slug: template.slug,
    imageUrl: template.imageUrl,
    width: template.width,
    height: template.height,
    isActive: template.isActive,
    slots: template.slots.map((slot, index) => ({
      id: `s-${index + 1}`,
      x: slot.x,
      y: slot.y,
      w: slot.w,
      h: slot.h,
    })),
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  }
}

export function toServerSlots(slots: Slot[]): ServerSlot[] {
  return slots.map(({ x, y, w, h }) => ({ x, y, w, h }))
}
