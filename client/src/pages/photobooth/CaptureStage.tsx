import type { RefObject } from 'react'
import { motion } from 'motion/react'
import { Icon } from '../../components/Icon'
import type { Facing } from '../../lib/camera'
import type { PhotoShot } from '../../data/types'
import { stageMotion, type ShootSub } from './types'

interface CaptureStageProps {
  reducedMotion: boolean
  shotIndex: number
  totalShots: number
  facing: Facing
  videoRef: RefObject<HTMLVideoElement | null>
  cameraError: string | null
  cameraStarting: boolean
  retryShootCamera: () => void | Promise<void>
  shots: PhotoShot[]
  sub: ShootSub
  count: number
}

export function CaptureStage({
  reducedMotion,
  shotIndex,
  totalShots,
  facing,
  videoRef,
  cameraError,
  cameraStarting,
  retryShootCamera,
  shots,
  sub,
  count,
}: CaptureStageProps) {
  return (
          <motion.div
            {...stageMotion(reducedMotion)}
            className="flex flex-1 flex-col items-center gap-4"
          >
            <div className="flex w-full items-center justify-between gap-3">
              <p className="mono-data text-sm">
                Shot {Math.min(shotIndex + 1, totalShots)} of {totalShots}
              </p>
              <p className="mono-label text-ink-inverse-muted">Camera {facing}</p>
            </div>

            <div className="relative flex aspect-[4/5] w-full max-w-sm items-center justify-center overflow-hidden border-2 border-ink-inverse bg-ink sm:aspect-[3/4]">
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                poster="/brand/landing/camera-front-800.webp"
                aria-label="Live camera preview"
                className="absolute inset-0 h-full w-full object-cover"
              />
              {cameraError ? (
                <div
                  role="alert"
                  className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 bg-ink p-5 text-center"
                >
                  <Icon name="camera" className="size-10 text-ink-inverse-muted" />
                  <p className="max-w-xs text-sm leading-6 text-ink-inverse">
                    {cameraError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void retryShootCamera()}
                    disabled={cameraStarting}
                    aria-busy={cameraStarting}
                    className="btn btn-primary"
                  >
                    {cameraStarting ? 'Starting camera…' : 'Retry'}
                  </button>
                </div>
              ) : sub === 'gap' ? (
                <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 border border-dashed border-border-inverse bg-ink p-5 text-center">
                  <div className="aspect-[4/5] w-24 overflow-hidden border-2 border-ink-inverse sm:w-28">
                    {shots[shots.length - 1] && (
                      <img
                        src={shots[shots.length - 1].url}
                        alt={`Captured photo ${shots[shots.length - 1].index}`}
                        className="block h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <p className="mono-label text-ink-inverse-muted">
                    Beat {Math.min(shotIndex + 1, totalShots)} of {totalShots}
                  </p>
                  <p className="font-mono text-5xl font-semibold leading-none text-accent sm:text-6xl">
                    Pause
                  </p>
                  <p className="max-w-xs text-sm text-ink-inverse">
                    Hold still for a moment.
                  </p>
                  <div className="h-1.5 w-full max-w-[220px] overflow-hidden bg-surface-inverse-raised">
                    <div
                      key={`wait-${shotIndex}`}
                      className="wait-line h-full w-full bg-accent"
                    />
                  </div>
                  <div className="flex items-end gap-1.5" aria-hidden="true">
                    {Array.from({ length: 5 }, (_, index) => (
                      <span
                        key={index}
                        className={`h-2 w-1 ${index < 2 ? 'bg-accent' : 'bg-border-inverse'}`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <div
                    className="pointer-events-none absolute inset-0 z-10 text-border-inverse"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-x-6 top-1/2 h-px bg-border-inverse" />
                    <span className="absolute inset-y-6 left-1/2 w-px bg-border-inverse" />
                  </div>
                  {cameraStarting ? (
                    <div className="relative z-10 flex flex-col items-center gap-3 px-4 text-center">
                      <Icon name="camera" className="size-12 text-ink-inverse-muted" />
                      <p className="mono-label text-ink-inverse-muted">
                        Starting camera…
                      </p>
                    </div>
                  ) : (
                    <p className="mono-label absolute left-3 top-3 z-10 text-ink-inverse-muted">
                      Live camera
                    </p>
                  )}
                  {sub !== 'flash' && (
                    <div className="absolute inset-x-0 bottom-5 z-10 flex flex-col items-center gap-3">
                      <p className="font-mono text-[6rem] font-semibold leading-none text-accent sm:text-[7.5rem]">
                        <span
                          key={`${shotIndex}-${count}`}
                          className="count-tick inline-block"
                        >
                          {count}
                        </span>
                      </p>
                      <div className="flex items-end gap-1.5" aria-hidden="true">
                        {Array.from({ length: 5 }, (_, index) => (
                          <span
                            key={index}
                            className={`w-1.5 ${
                              index < count ? 'h-5 bg-accent' : 'h-3 bg-border-inverse'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mono-label text-ink-inverse-muted">
                        Seconds before shutter
                      </p>
                    </div>
                  )}
                </>
              )}

              {sub === 'flash' && !reducedMotion && (
                <div
                  key={`flash-${shotIndex}`}
                  className="flash-layer pointer-events-none fixed inset-0 z-40 bg-surface"
                />
              )}
            </div>
            <div
              role="group"
              aria-label="Shot progress"
              className="flex w-full max-w-sm gap-1"
            >
              {Array.from({ length: totalShots }, (_, index) => {
                const state =
                  index < shots.length
                    ? 'done'
                    : index === shotIndex
                      ? 'current'
                      : 'upcoming'
                return (
                  <span
                    key={index}
                    aria-current={state === 'current' ? 'step' : undefined}
                    className={`h-2 flex-1 ${
                      state === 'done'
                        ? 'bg-accent'
                        : state === 'current'
                          ? 'bg-ink-inverse'
                          : 'bg-surface-inverse-raised'
                    }`}
                  >
                    <span className="sr-only">
                      Shot {index + 1}{' '}
                      {state === 'done'
                        ? 'captured'
                        : state === 'current'
                          ? 'current'
                          : 'upcoming'}
                    </span>
                  </span>
                )
              })}
            </div>
          </motion.div>
  )
}
