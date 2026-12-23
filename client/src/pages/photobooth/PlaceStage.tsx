import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { TemplateBackground } from '../../components/TemplateArt'
import type { PhotoShot, Slot, SlotTransform, Template } from '../../data/types'
import {
  coverSizeFor,
  DEFAULT_TRANSFORM,
  MAX_SCALE,
  MIN_SCALE,
  PHOTO_ASPECT,
  transformCss,
} from '../../lib/transform'
import { AdjustPhotoPanel } from './AdjustPhotoPanel'
import type { SlotPlacement } from './types'

interface PlaceStageProps {
  template: Template
  shots: PhotoShot[]
  selectedShots: PhotoShot[]
  placements: Record<string, SlotPlacement>
  transforms: SlotTransform[]
  activePhotoId: string | null
  adjustSlotId: string | null
  filledCount: number
  onSelectPhoto: (shotId: string) => void
  onSlotTap: (slot: Slot) => void
  onAdjustTransform: (slot: Slot, transform: SlotTransform) => void
  onResetSlot: (slot: Slot) => void
  onRemoveSlot: (slot: Slot) => void
  onDoneAdjust: () => void
  onContinue: () => void
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  scale: number
  width: number
  height: number
  moved: boolean
}

export function PlaceStage({
  template,
  shots,
  selectedShots,
  placements,
  transforms,
  activePhotoId,
  adjustSlotId,
  filledCount,
  onSelectPhoto,
  onSlotTap,
  onAdjustTransform,
  onResetSlot,
  onRemoveSlot,
  onDoneAdjust,
  onContinue,
}: PlaceStageProps) {
  const slotBorder = 'border-ink-inverse'
  const slotText = 'text-ink-inverse'
  const placedIds = new Set(
    Object.values(placements).map((placement) => placement.shotId),
  )
  const activeShot = selectedShots.find((shot) => shot.id === activePhotoId)
  const dragRef = useRef<DragState | null>(null)
  const suppressClickRef = useRef(false)
  const adjustIndex = template.slots.findIndex((slot) => slot.id === adjustSlotId)
  const adjustSlot = adjustIndex >= 0 ? template.slots[adjustIndex] : null
  const adjustPlacement = adjustSlot ? placements[adjustSlot.id] : undefined
  const adjustShot = adjustPlacement
    ? shots.find((shot) => shot.id === adjustPlacement.shotId) ?? null
    : null
  const adjustTransform =
    adjustIndex >= 0 ? transforms[adjustIndex] ?? DEFAULT_TRANSFORM : DEFAULT_TRANSFORM

  const handlePointerDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    slot: Slot,
    index: number,
  ) => {
    if (adjustSlotId !== slot.id || !placements[slot.id]) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    const transform = transforms[index] ?? DEFAULT_TRANSFORM
    suppressClickRef.current = false
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: transform.offsetX,
      offsetY: transform.offsetY,
      scale: transform.scale,
      width: rect.width,
      height: rect.height,
      moved: false,
    }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Pointer capture can fail if the pointer already ended; drag still works while over the slot.
    }
  }

  const handlePointerMove = (
    event: ReactPointerEvent<HTMLButtonElement>,
    slot: Slot,
  ) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    if (drag.width <= 0 || drag.height <= 0) return
    const deltaX = (event.clientX - drag.startX) / drag.width
    const deltaY = (event.clientY - drag.startY) / drag.height
    if (Math.abs(event.clientX - drag.startX) > 3 || Math.abs(event.clientY - drag.startY) > 3) {
      drag.moved = true
    }
    onAdjustTransform(slot, {
      offsetX: drag.offsetX + deltaX,
      offsetY: drag.offsetY + deltaY,
      scale: drag.scale,
    })
  }

  const endDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const cancelled = event.type === 'pointercancel'
    suppressClickRef.current = !cancelled && drag.moved
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (suppressClickRef.current) {
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 0)
    }
  }

  const setZoom = (slot: Slot, scale: number) => {
    const index = template.slots.findIndex((item) => item.id === slot.id)
    const transform = transforms[index] ?? DEFAULT_TRANSFORM
    const nextScale = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, Math.round(scale * 100) / 100),
    )
    onAdjustTransform(slot, { ...transform, scale: nextScale })
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-inverse pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold sm:text-3xl">
            Place photos in slots
          </h1>
          <p className="mt-1 max-w-xl text-sm text-ink-inverse-muted">
            Tap a photo, then tap a slot. Tap a filled slot to adjust it.
          </p>
        </div>
        <p className="mono-data border-2 border-ink-inverse px-3 py-1.5 text-sm">
          Filled {filledCount} of {template.slots.length}
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)] sm:items-start lg:gap-8">
        <div className="mx-auto w-full max-w-xs border-2 border-ink-inverse bg-ink p-1.5 sm:mx-0 sm:max-w-none">
          <div
            style={{ aspectRatio: `${template.width} / ${template.height}` }}
            className="relative w-full overflow-hidden"
          >
            <TemplateBackground image={template.imageUrl} />
            {template.slots.map((slot, index) => {
              const placement = placements[slot.id]
              const shot = placement
                ? shots.find((item) => item.id === placement.shotId) ?? null
                : null
              const transform = transforms[index] ?? DEFAULT_TRANSFORM
              const isAdjusting = adjustSlotId === slot.id
              const shotAspect =
                shot && shot.width > 0 && shot.height > 0
                  ? shot.width / shot.height
                  : PHOTO_ASPECT
              const cover = coverSizeFor(
                slot,
                template.width,
                template.height,
                shotAspect,
              )
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    if (suppressClickRef.current) {
                      suppressClickRef.current = false
                      return
                    }
                    onSlotTap(slot)
                  }}
                  onPointerDown={(event) => handlePointerDown(event, slot, index)}
                  onPointerMove={(event) => handlePointerMove(event, slot)}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  aria-label={`Slot ${index + 1}${
                    shot ? ` with photo ${shot.index}` : ' empty'
                  }`}
                  aria-pressed={shot ? isAdjusting : undefined}
                  className={`absolute overflow-hidden p-0 text-left ${
                    isAdjusting
                      ? shot
                        ? 'z-10 cursor-grab select-none active:cursor-grabbing'
                        : 'z-10'
                      : ''
                  }`}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    width: `${slot.w}%`,
                    height: `${slot.h}%`,
                    touchAction: isAdjusting ? 'none' : undefined,
                  }}
                >
                  {shot ? (
                    <div key={shot.id} className="slot-snap h-full w-full">
                      <div
                        className="h-full w-full origin-center"
                        style={{ transform: transformCss(transform) }}
                      >
                        <div className="relative h-full w-full">
                          <img
                            src={shot.url}
                            alt=""
                            draggable={false}
                            className="pointer-events-none absolute left-1/2 top-1/2 block max-w-none -translate-x-1/2 -translate-y-1/2 object-cover"
                            style={{
                              width: `${cover.width * 100}%`,
                              height: `${cover.height * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span
                      className={`mono-data absolute left-1.5 top-1.5 text-xs font-semibold ${slotText}`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 border-2 ${
                      shot
                        ? isAdjusting
                          ? 'border-accent'
                          : slotBorder
                        : `border-dashed ${slotBorder}`
                    }`}
                  />
                  {shot && isAdjusting && (
                    <span
                      aria-hidden="true"
                      className="mono-data pointer-events-none absolute bottom-0 left-0 right-0 bg-accent-strong px-1 py-0.5 text-center text-[10px] font-semibold text-ink-inverse"
                    >
                      Adjusting
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {adjustSlot && adjustPlacement && adjustShot && (
            <AdjustPhotoPanel
              adjustIndex={adjustIndex}
              adjustSlot={adjustSlot}
              adjustShot={adjustShot}
              adjustTransform={adjustTransform}
              onSetZoom={setZoom}
              onResetSlot={onResetSlot}
              onDoneAdjust={onDoneAdjust}
              onRemoveSlot={onRemoveSlot}
            />
          )}
          <p className="mono-label text-ink-inverse-muted">Chosen photos</p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-2">
            {selectedShots.map((shot) => {
              const placed = placedIds.has(shot.id)
              const active = activePhotoId === shot.id
              return (
                <li key={shot.id}>
                  <button
                    type="button"
                    disabled={placed}
                    onClick={() => onSelectPhoto(shot.id)}
                    aria-pressed={active}
                    className={`relative block w-full overflow-hidden border-2 text-left disabled:opacity-60 ${
                      active ? 'border-accent' : 'border-ink-inverse'
                    }`}
                  >
                    <div className="aspect-[4/5] w-full">
                      <img
                        src={shot.url}
                        alt={`Photo ${shot.index}`}
                        className="block h-full w-full object-cover"
                      />
                    </div>
                    <span
                      className={`mono-data block px-1.5 py-1.5 text-[11px] leading-tight ${
                        active
                          ? 'bg-accent-strong text-ink-inverse'
                          : 'bg-surface-inverse text-ink-inverse'
                      }`}
                    >
                      {placed
                        ? 'Already placed'
                        : active
                          ? 'Pick a slot'
                          : `Photo ${shot.index}`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          {activeShot && (
            <p
              role="status"
              className="border border-accent px-3 py-2 text-sm text-ink-inverse"
            >
              Now tap a slot to place photo {activeShot.index}.
            </p>
          )}

          <button
            type="button"
            disabled={filledCount !== template.slots.length}
            onClick={onContinue}
            className="btn btn-primary mt-auto w-full sm:w-auto sm:self-start"
          >
            View result
          </button>
        </div>
      </div>
    </div>
  )
}
