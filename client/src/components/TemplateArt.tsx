import type { CSSProperties } from 'react'
import type { PhotoShot, Slot, SlotTransform } from '../data/types'
import {
  coverSizeFor,
  DEFAULT_TRANSFORM,
  PHOTO_ASPECT,
  transformCss,
} from '../lib/transform'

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

type ArtShot = Pick<PhotoShot, 'id' | 'index' | 'url'> &
  Partial<Pick<PhotoShot, 'width' | 'height'>>

interface TemplateArtProps {
  image: string
  width?: number
  height?: number
  slots: Slot[]
  shots?: Array<ArtShot | null>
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
        const photoAspect =
          shot && shot.width && shot.height && shot.width > 0 && shot.height > 0
            ? shot.width / shot.height
            : PHOTO_ASPECT
        const cover = coverSizeFor(slot, width, height, photoAspect)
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
