import type { CSSProperties } from 'react'
import type { DummyShot, Slot, SlotTransform } from '../data/types'
import { DEFAULT_TRANSFORM, transformCss } from '../lib/transform'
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
  transforms?: Array<SlotTransform | undefined>
  className?: string
  animateSlots?: boolean
  framed?: boolean
}

interface TemplateFrameProps extends TemplateArtProps {
  frameAspect?: number
  frameClassName?: string
}

export function TemplateFrame({
  frameAspect = 4 / 5,
  frameClassName = '',
  width = 900,
  height = 1200,
  ...artProps
}: TemplateFrameProps) {
  const ratio = width / height
  const containedStyle: CSSProperties =
    ratio >= frameAspect
      ? { width: '100%', aspectRatio: `${width} / ${height}` }
      : { height: '100%', aspectRatio: `${width} / ${height}` }

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden bg-surface-raised ${frameClassName}`}
      style={{ aspectRatio: String(frameAspect) }}
    >
      <div style={containedStyle} className="max-h-full max-w-full">
        <TemplateArt {...artProps} width={width} height={height} />
      </div>
    </div>
  )
}

export function TemplateArt({
  image,
  width = 900,
  height = 1200,
  slots,
  shots,
  transforms,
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
        const transform = transforms?.[index] ?? DEFAULT_TRANSFORM
        return (
          <div
            key={slot.id}
            className="absolute overflow-hidden"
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
                <div
                  className="h-full w-full origin-center"
                  style={{ transform: transformCss(transform) }}
                >
                  <DummyPhoto shot={shot} />
                </div>
              </div>
            ) : (
              <span
                className="mono-data absolute left-1 top-1 z-10 bg-surface px-1 text-[10px] font-semibold text-ink"
                aria-hidden="true"
              >
                {index + 1}
              </span>
            )}
            <span
              className="pointer-events-none absolute inset-0 border-2 border-ink"
              aria-hidden="true"
            />
          </div>
        )
      })}
    </div>
  )
}
