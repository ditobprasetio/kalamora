import type { PhotoShot } from '../../data/types'

interface SelectStageProps {
  slotCount: number
  totalShots: number
  shots: PhotoShot[]
  selectedIds: string[]
  onToggleSelected: (shotId: string) => void
  onArrange: () => void
}

export function SelectStage({
  slotCount,
  totalShots,
  shots,
  selectedIds,
  onToggleSelected,
  onArrange,
}: SelectStageProps) {
  return (
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-inverse pb-4">
              <div className="min-w-0">
                <h1 className="text-2xl font-semibold sm:text-3xl">
                  Pick {slotCount} favourite {slotCount === 1 ? 'photo' : 'photos'}
                </h1>
                <p className="mt-1 max-w-xl text-sm text-ink-inverse-muted">
                  {totalShots} {totalShots === 1 ? 'shot' : 'shots'} done. Now pick the
                  ones you like most.
                </p>
              </div>
              <p role="status" className="mono-data border-2 border-ink-inverse px-3 py-1.5 text-sm">
                Selected {selectedIds.length} of {slotCount}
              </p>
            </div>

            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {shots.map((shot) => {
                const selected = selectedIds.includes(shot.id)
                const order = selectedIds.indexOf(shot.id) + 1
                return (
                  <li key={shot.id}>
                    <button
                      type="button"
                      onClick={() => onToggleSelected(shot.id)}
                      aria-pressed={selected}
                      aria-label={`Photo ${shot.index}${selected ? `, selected ${order}` : ', not selected'}`}
                      className={`relative block w-full overflow-hidden border-2 text-left ${
                        selected ? 'border-accent' : 'border-ink-inverse'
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
                        className={`mono-data flex items-center justify-between gap-2 px-2 py-2 text-xs ${
                          selected
                            ? 'bg-accent-strong text-ink-inverse'
                            : 'bg-surface-inverse text-ink-inverse'
                        }`}
                      >
                        <span>Photo {String(shot.index).padStart(2, '0')}</span>
                        <span className="mono-label">
                          {selected ? `Keep ${order}` : 'Pick'}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            {selectedIds.length >= slotCount && (
              <p role="status" className="text-sm text-ink-inverse-muted">
                Slots are full. Deselect one photo to swap it.
              </p>
            )}

            <div className="mt-auto flex flex-col gap-3 border-t border-border-inverse pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="mono-data text-sm text-ink-inverse-muted">
                {selectedIds.length} of {slotCount} kept
              </p>
              <button
                type="button"
                disabled={selectedIds.length !== slotCount}
                onClick={onArrange}
                className="btn btn-primary w-full whitespace-nowrap sm:w-auto"
              >
                Arrange slots
              </button>
            </div>
          </div>
  )
}
