import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Slot } from '../data/types'
import {
  clampSlot,
  MIN_SLOT_SIZE,
  makeSlot,
  overlapPairs,
} from '../lib/slots'
import { Icon } from './Icon'
import { TemplateBackground } from './TemplateArt'

interface SlotEditorProps {
  image?: string
  width?: number
  height?: number
  slots: Slot[]
  onChange: (slots: Slot[]) => void
}

type DragMode = 'move' | 'resize'

interface DragState {
  mode: DragMode
  slotId: string
  pointerId: number
  startX: number
  startY: number
  orig: Slot
  rect: DOMRect
  captureTarget: HTMLElement
}

const fieldLabels = {
  x: 'X',
  y: 'Y',
  w: 'Width',
  h: 'Height',
} as const

type SlotField = keyof typeof fieldLabels

export function SlotEditor({
  image,
  width = 900,
  height = 1200,
  slots,
  onChange,
}: SlotEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const slotsRef = useRef(slots)
  const dragRef = useRef<DragState | null>(null)

  const [selectedId, setSelectedId] = useState<string | null>(slots[0]?.id ?? null)
  const [clamped, setClamped] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    slotsRef.current = slots
  }, [slots])

  const activeId = slots.some((slot) => slot.id === selectedId)
    ? selectedId
    : slots[0]?.id ?? null
  const pairs = overlapPairs(slots)
  const overlapping = new Set<number>()
  pairs.forEach(([a, b]) => {
    overlapping.add(a)
    overlapping.add(b)
  })

  const updateSlot = (id: string, patch: Partial<Slot>) => {
    onChange(
      slotsRef.current.map((slot) =>
        slot.id === id ? clampSlot({ ...slot, ...patch }) : slot,
      ),
    )
  }

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLElement>,
    slot: Slot,
    mode: DragMode,
  ) => {
    const canvas = canvasRef.current
    if (!canvas) return
    event.preventDefault()
    event.stopPropagation()
    const rect = canvas.getBoundingClientRect()
    dragRef.current = {
      mode,
      slotId: slot.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      orig: { ...slot },
      rect,
      captureTarget: event.currentTarget,
    }
    setSelectedId(slot.id)
    setClamped(false)
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    event.preventDefault()
    const dx = ((event.clientX - drag.startX) / drag.rect.width) * 100
    const dy = ((event.clientY - drag.startY) / drag.rect.height) * 100
    const raw: Slot =
      drag.mode === 'move'
        ? { ...drag.orig, x: drag.orig.x + dx, y: drag.orig.y + dy }
        : { ...drag.orig, w: drag.orig.w + dx, h: drag.orig.h + dy }
    const next = clampSlot(raw)
    const wasClamped =
      Math.abs(next.x - raw.x) > 0.05 ||
      Math.abs(next.y - raw.y) > 0.05 ||
      Math.abs(next.w - raw.w) > 0.05 ||
      Math.abs(next.h - raw.h) > 0.05
    if (wasClamped) setClamped(true)
    onChange(
      slotsRef.current.map((slot) => (slot.id === drag.slotId ? next : slot)),
    )
  }

  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    setDragging(false)
    if (drag.captureTarget.hasPointerCapture(event.pointerId)) {
      drag.captureTarget.releasePointerCapture(event.pointerId)
    }
  }

  const addSlot = () => {
    if (slots.length >= 6) return
    const next = makeSlot(slots.length, slots.length + 1)
    onChange([...slots, next])
    setSelectedId(next.id)
    setClamped(false)
  }

  const removeSlot = (id: string) => {
    if (slots.length <= 1) return
    const remaining = slots.filter((slot) => slot.id !== id)
    onChange(remaining)
    if (activeId === id) {
      setSelectedId(remaining[0]?.id ?? null)
    }
  }

  return (
    <div className="flex min-w-0 flex-col border-2 border-ink bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink bg-ink px-3 py-2 text-ink-inverse">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono-label text-ink-inverse-muted">Slot editor</span>
          <span className="mono-data border border-border-inverse px-1.5 py-0.5 text-xs">
            {slots.length.toString().padStart(2, '0')} / 06
          </span>
        </div>
        <button
          type="button"
          onClick={addSlot}
          disabled={slots.length >= 6}
          className="btn btn-inverse-outline min-h-11 shrink-0 whitespace-nowrap px-3 text-xs"
        >
          <Icon name="plus" className="size-4" />
          Add slot
        </button>
      </div>

      <div className="flex flex-col gap-4 p-3 sm:p-4">
        <div className="mx-auto w-full max-w-md lg:max-w-lg">
          <div className="border-2 border-ink bg-surface-raised p-2">
            <div
              ref={canvasRef}
              style={{ aspectRatio: `${width} / ${height}` }}
              className="relative w-full touch-none select-none overflow-hidden border-2 border-ink bg-surface"
            >
              {image ? (
                <TemplateBackground image={image} />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface-raised p-6 text-center">
                  <img
                    src="/brand/graphics/slot-frame.svg"
                    alt=""
                    className="h-14 w-14"
                    width={56}
                    height={56}
                    aria-hidden="true"
                  />
                  <p className="max-w-[16rem] text-sm text-ink-muted">
                    Upload a template image to preview the slot layout.
                  </p>
                </div>
              )}
              {slots.map((slot, index) => {
                const active = activeId === slot.id
                const overlap = overlapping.has(index)
                const borderColor = overlap
                  ? 'border-danger'
                  : active
                    ? 'border-accent-strong'
                    : 'border-ink'
                const chipTone = active
                  ? 'bg-accent-strong text-ink-inverse border-accent-strong'
                  : 'bg-surface text-ink border-ink'
                return (
                  <div
                    key={slot.id}
                    onPointerDown={(event) => handlePointerDown(event, slot, 'move')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className={`absolute cursor-move touch-none border-2 ${borderColor} ${
                      active ? 'border-4' : ''
                    } ${dragging ? 'cursor-grabbing' : ''}`}
                    style={{
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      width: `${slot.w}%`,
                      height: `${slot.h}%`,
                    }}
                  >
                    <span
                      className={`mono-data absolute left-1 top-1 inline-flex min-w-5 items-center justify-center border px-1 text-[10px] font-semibold ${chipTone}`}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <span
                      className={`pointer-events-none absolute bottom-1 left-1 hidden border border-ink bg-surface p-0.5 text-ink sm:block`}
                      aria-hidden="true"
                    >
                      <Icon name="move" className="size-3.5" />
                    </span>
                    <button
                      type="button"
                      onPointerDown={(event) => handlePointerDown(event, slot, 'resize')}
                      aria-label={`Resize slot ${index + 1}`}
                      className="absolute bottom-0 right-0 flex size-11 cursor-nwse-resize touch-none items-end justify-end p-1"
                    >
                      <span className="flex size-5 items-center justify-center border-2 border-ink bg-surface text-ink">
                        <Icon name="resize" className="size-3" />
                      </span>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
          <p className="mt-2 text-xs leading-5 text-ink-muted">
            Drag a box to move it, or pull the corner handle to resize. Slots stay
            inside the {width} × {height} px canvas.
          </p>
        </div>

        <div aria-live="polite" className="flex flex-col gap-1">
          {clamped && (
            <p className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger">
              Slot kept inside the canvas.
            </p>
          )}
          {pairs.map(([a, b]) => (
            <p
              key={`${a}-${b}`}
              className="border-l-4 border-danger bg-surface-raised px-3 py-2 text-sm text-danger"
            >
              Slot {a + 1} and Slot {b + 1} overlap. Move or shrink one of them.
            </p>
          ))}
        </div>

        <ul className="grid gap-2 sm:grid-cols-2">
          {slots.map((slot, index) => {
            const active = activeId === slot.id
            const overlap = overlapping.has(index)
            return (
              <li
                key={slot.id}
                className={`min-w-0 border-2 p-2.5 ${
                  overlap
                    ? 'border-danger'
                    : active
                      ? 'border-accent-strong bg-surface'
                      : 'border-border-subtle'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedId(slot.id)}
                      aria-pressed={active}
                      className="inline-flex min-h-11 items-center whitespace-nowrap text-left text-sm font-medium"
                    >
                      <span
                        className={`mono-data mr-2 inline-flex min-h-7 min-w-7 items-center justify-center border px-1 text-xs ${
                          active
                            ? 'border-ink bg-ink text-ink-inverse'
                            : 'border-ink text-ink'
                        }`}
                      >
                        {index + 1}
                      </span>
                      Slot {String(index + 1).padStart(2, '0')}
                    </button>
                    {active && (
                      <span className="mono-label text-ink-muted">Selected</span>
                    )}
                    {overlap && <span className="text-xs text-danger">Overlap</span>}
                  </div>
                  <button
                    type="button"
                    disabled={slots.length <= 1}
                    onClick={() => removeSlot(slot.id)}
                    className="btn btn-danger min-h-11 shrink-0 whitespace-nowrap px-2 text-xs"
                  >
                    <Icon name="delete" className="size-4" />
                    Remove
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(Object.keys(fieldLabels) as SlotField[]).map((field) => (
                    <label
                      key={field}
                      className="flex min-w-0 flex-col gap-1 text-xs text-ink-muted"
                    >
                      {fieldLabels[field]} (%)
                      <input
                        type="number"
                        min={field === 'x' || field === 'y' ? 0 : MIN_SLOT_SIZE}
                        max={100}
                        step={0.1}
                        value={slot[field]}
                        onFocus={() => setSelectedId(slot.id)}
                        onChange={(event) => {
                          if (event.target.value === '') return
                          const value = Number(event.target.value)
                          if (Number.isNaN(value)) return
                          updateSlot(slot.id, { [field]: value })
                        }}
                        aria-label={`Slot ${index + 1} ${fieldLabels[field]} percent`}
                        className="mono-data min-h-11 w-full min-w-0 border-2 border-border bg-surface px-2 text-base text-ink"
                      />
                    </label>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
