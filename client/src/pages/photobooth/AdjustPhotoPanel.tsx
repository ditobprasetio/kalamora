import type { PhotoShot, Slot, SlotTransform } from '../../data/types'
import { MAX_SCALE, MIN_SCALE } from '../../lib/transform'

interface AdjustPhotoPanelProps {
  adjustIndex: number
  adjustSlot: Slot
  adjustShot: PhotoShot
  adjustTransform: SlotTransform
  onSetZoom: (slot: Slot, scale: number) => void
  onResetSlot: (slot: Slot) => void
  onDoneAdjust: () => void
  onRemoveSlot: (slot: Slot) => void
}

export function AdjustPhotoPanel({
  adjustIndex,
  adjustSlot,
  adjustShot,
  adjustTransform,
  onSetZoom,
  onResetSlot,
  onDoneAdjust,
  onRemoveSlot,
}: AdjustPhotoPanelProps) {
  return (
            <section
              aria-label={`Adjust photo in slot ${adjustIndex + 1}`}
              className="border-2 border-accent p-3 sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">Adjust photo</h2>
                  <p className="mono-data mt-0.5 text-xs text-ink-inverse-muted">
                    Slot {String(adjustIndex + 1).padStart(2, '0')} · Photo{' '}
                    {adjustShot.index}
                  </p>
                </div>
                <p
                  role="status"
                  aria-live="polite"
                  className="mono-data text-sm font-semibold"
                >
                  {Math.round(adjustTransform.scale * 100)}%
                </p>
              </div>
              <p className="mt-2 text-sm text-ink-inverse-muted">
                Drag the photo to move it within the slot. Use zoom to enlarge
                it, then drag again to reposition.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetZoom(adjustSlot, adjustTransform.scale - 0.1)}
                  disabled={adjustTransform.scale <= MIN_SCALE}
                  aria-label="Zoom out"
                  className="btn btn-inverse-outline size-11 shrink-0 px-0 text-lg"
                >
                  −
                </button>
                <label className="flex min-h-11 min-w-0 flex-1 items-center">
                  <span className="sr-only">Zoom</span>
                  <input
                    type="range"
                    min={MIN_SCALE}
                    max={MAX_SCALE}
                    step={0.01}
                    value={adjustTransform.scale}
                    onChange={(event) =>
                      onSetZoom(adjustSlot, Number(event.target.value))
                    }
                    aria-label={`Zoom photo in slot ${adjustIndex + 1}`}
                    aria-valuetext={`${Math.round(adjustTransform.scale * 100)} percent`}
                    className="h-11 w-full min-w-0 cursor-pointer accent-[var(--color-accent)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onSetZoom(adjustSlot, adjustTransform.scale + 0.1)}
                  disabled={adjustTransform.scale >= MAX_SCALE}
                  aria-label="Zoom in"
                  className="btn btn-inverse-outline size-11 shrink-0 px-0 text-lg"
                >
                  +
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onResetSlot(adjustSlot)}
                  className="btn btn-inverse-outline"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={onDoneAdjust}
                  className="btn btn-primary"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveSlot(adjustSlot)}
                  className="btn btn-inverse-outline"
                >
                  Remove from slot
                </button>
              </div>
            </section>
  )
}
