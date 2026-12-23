import type { Slot } from '../data/types'

export const MIN_SLOT_SIZE = 14

export function roundPct(value: number): number {
  return Math.round(value * 10) / 10
}

export function clampSlot(slot: Slot): Slot {
  const w = Math.min(100, Math.max(MIN_SLOT_SIZE, slot.w))
  const h = Math.min(100, Math.max(MIN_SLOT_SIZE, slot.h))
  const x = Math.min(100 - w, Math.max(0, slot.x))
  const y = Math.min(100 - h, Math.max(0, slot.y))
  return {
    id: slot.id,
    x: roundPct(x),
    y: roundPct(y),
    w: roundPct(w),
    h: roundPct(h),
  }
}

export function slotsOverlap(a: Slot, b: Slot): boolean {
  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
  const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return overlapX > 0.5 && overlapY > 0.5
}

export function overlapPairs(slots: Slot[]): Array<[number, number]> {
  const pairs: Array<[number, number]> = []
  for (let i = 0; i < slots.length; i += 1) {
    for (let j = i + 1; j < slots.length; j += 1) {
      if (slotsOverlap(slots[i], slots[j])) pairs.push([i, j])
    }
  }
  return pairs
}

export function shotsForSlots(slotCount: number): number {
  return Math.min(2 * slotCount, 10)
}

export function makeSlot(index: number, slotCount: number): Slot {
  const id = `s-${Date.now().toString(36)}-${index + 1}`
  if (slotCount <= 1) {
    return { id, x: 12, y: 8, w: 76, h: 84 }
  }
  const cols = 2
  const rows = Math.ceil(slotCount / cols)
  const gap = 4
  const cellW = (100 - gap * (cols + 1)) / cols
  const cellH = (100 - gap * (rows + 1)) / rows
  const col = index % cols
  const row = Math.floor(index / cols)
  return clampSlot({
    id,
    x: gap + col * (cellW + gap),
    y: gap + row * (cellH + gap),
    w: cellW,
    h: cellH,
  })
}
