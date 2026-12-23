import { TemplateArt } from '../../components/TemplateArt'
import type { PhotoShot, SlotTransform, Template } from '../../data/types'
import { RESULT_EJECT_MS } from '../../lib/wait'

interface EjectStageProps {
  template: Template
  shots: Array<PhotoShot | null>
  transforms: SlotTransform[]
  reducedMotion: boolean
}

export function EjectStage({
  template,
  shots,
  transforms,
  reducedMotion,
}: EjectStageProps) {
  if (reducedMotion) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-4">
        <div className="w-full max-w-[220px] border-2 border-ink-inverse bg-ink p-1.5 sm:max-w-[260px]">
          <TemplateArt
            image={template.imageUrl}
            width={template.width}
            height={template.height}
            slots={template.slots}
            shots={shots}
            transforms={transforms}
            framed={false}
          />
        </div>
        <p role="status" className="mono-label text-center text-ink-inverse-muted">
          Saving your photo…
        </p>
      </div>
    )
  }
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-4">
      <div className="w-full max-w-[240px] sm:max-w-[280px]">
        <div className="relative">
          <picture>
            <source
              type="image/webp"
              srcSet="/brand/landing/camera-front-800.webp 800w, /brand/landing/camera-front.webp 1600w"
              sizes="(min-width: 640px) 280px, 240px"
            />
            <img
              src="/brand/landing/camera-front.png"
              alt=""
              width={1600}
              height={1600}
              draggable={false}
              className="block h-auto w-full select-none"
            />
          </picture>
          <div className="eject-slot relative left-[1.9%] z-20 mx-auto -mt-[17.5%] w-[46%] overflow-hidden">
            <div
              className="eject-strip bg-white p-1.5 pb-4"
              style={{ animationDuration: `${RESULT_EJECT_MS}ms` }}
            >
              <TemplateArt
                image={template.imageUrl}
                width={template.width}
                height={template.height}
                slots={template.slots}
                shots={shots}
                transforms={transforms}
                framed={false}
              />
            </div>
          </div>
        </div>
      </div>
      <p
        className="mono-label text-center text-ink-inverse-muted"
        aria-hidden="true"
      >
        Developing your strip…
      </p>
    </div>
  )
}
