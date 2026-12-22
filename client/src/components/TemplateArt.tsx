import type { CSSProperties } from 'react'
import type { DummyShot, Slot } from '../data/types'
import { DummyPhoto } from './DummyPhoto'

interface TemplateBackgroundProps {
  image: string
}

export function TemplateBackground({ image }: TemplateBackgroundProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 bg-surface"
      aria-hidden="true"
    >
      <img
        src={image}
        alt=""
        className="block h-full w-full object-cover"
        draggable={false}
      />
    </div>
  )
}

interface TemplateArtProps {
  image: string
  width?: number
  height?: number
  slots: Slot[]
  shots?: Array<DummyShot | null>
  className?: string
  animateSlots?: boolean
  framed?: boolean
}

export function TemplateArt({
  image,
  width = 900,
  height = 1200,
  slots,
  shots,
  className = '',
  animateSlots = false,
  framed = true,
}: TemplateArtProps) {
  const aspectStyle: CSSProperties = { aspectRatio: `${width} / ${height}` }
  return (
    <div
      style={aspectStyle}
      className={`relative w-full overflow-hidden bg-surface ${
        framed ? 'border-2 border-ink' : ''
      } ${className}`}
    >
      <TemplateBackground image={image} />
      {slots.map((slot, index) => {
        const shot = shots?.[index] ?? null
        return (
          <div
            key={slot.id}
            className="absolute overflow-hidden border-2 border-ink"
            style={{
              left: `${slot.x}%`,
              top: `${slot.y}%`,
              width: `${slot.w}%`,
              height: `${slot.h}%`,
            }}
          >
            {shot ? (
              <div
                key={shot.id}
                className={`h-full w-full ${animateSlots ? 'slot-snap' : ''}`}
              >
                <DummyPhoto shot={shot} />
              </div>
            ) : (
              <span
                className="mono-data absolute left-1 top-1 bg-surface px-1 text-[10px] font-semibold text-ink"
                aria-hidden="true"
              >
                {index + 1}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
