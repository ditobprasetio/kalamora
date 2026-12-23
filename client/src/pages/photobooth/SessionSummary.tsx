import { motion } from 'motion/react'
import { Icon } from '../../components/Icon'
import { TemplateArt } from '../../components/TemplateArt'
import type { Template } from '../../data/types'
import { stageMotion } from './types'

interface SessionSummaryProps {
  template: Template
  slotCount: number
  totalShots: number
  cameraError: string | null
  cameraStarting: boolean
  reducedMotion: boolean
  onStart: () => void | Promise<void>
}

export function SessionSummary({
  template,
  slotCount,
  totalShots,
  cameraError,
  cameraStarting,
  reducedMotion,
  onStart,
}: SessionSummaryProps) {
  return (
          <motion.div
            {...stageMotion(reducedMotion)}
            className="grid flex-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10"
          >
            <div className="order-1 min-w-0 lg:col-span-5">
              <h1 className="display-section text-ink-inverse">{template.name}</h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-ink-inverse-muted">
                Your camera opens after you press start. A five-second countdown
                and a two-second pause between shots.
              </p>

              <dl className="mt-6 divide-y divide-border-inverse border-y border-border-inverse text-sm">
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Slot count</dt>
                  <dd className="mono-data font-medium">{slotCount}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Shots</dt>
                  <dd className="mono-data font-medium">
                    {totalShots} (min 2 × slots, 10)
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Countdown</dt>
                  <dd className="mono-data font-medium">5 seconds</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Gap between shots</dt>
                  <dd className="mono-data font-medium">2 seconds</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Retake</dt>
                  <dd className="mono-data font-medium">Not available</dd>
                </div>
              </dl>

              <p className="mt-4 text-sm text-ink-inverse-muted">
                Tick and shutter sounds start after you press start.
              </p>

              {cameraError ? (
                <div
                  role="alert"
                  className="mt-6 flex max-w-md flex-col gap-3 border-2 border-accent p-3 sm:p-4"
                >
                  <p className="text-sm leading-6 text-ink-inverse">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void onStart()}
                    disabled={cameraStarting}
                    aria-busy={cameraStarting}
                    className="btn btn-primary w-full sm:w-auto sm:self-start"
                  >
                    <Icon name="camera" className="size-5" />
                    {cameraStarting ? 'Starting camera…' : 'Retry'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void onStart()}
                  disabled={cameraStarting}
                  aria-busy={cameraStarting}
                  className="btn btn-primary mt-6 w-full sm:w-auto"
                >
                  <Icon name="camera" className="size-5" />
                  {cameraStarting ? 'Requesting camera…' : 'Start session'}
                </button>
              )}
            </div>

            <div className="order-2 min-w-0 lg:col-span-7">
              <div className="mx-auto w-full max-w-md border-2 border-ink-inverse bg-ink p-1.5 lg:mr-0 lg:ml-auto">
                <TemplateArt
                  image={template.imageUrl}
                  width={template.width}
                  height={template.height}
                  slots={template.slots}
                  framed={false}
                />
              </div>
              <p className="mono-label mx-auto mt-2 max-w-md text-ink-inverse-muted lg:mr-0 lg:ml-auto">
                Template preview · {template.width} × {template.height}
              </p>
            </div>
          </motion.div>
  )
}
