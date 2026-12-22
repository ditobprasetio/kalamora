import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { motion, type MotionProps } from 'motion/react'
import { DummyPhoto } from '../components/DummyPhoto'
import { Icon } from '../components/Icon'
import { TemplateArt, TemplateBackground } from '../components/TemplateArt'
import type { DummyShot, Slot, Template } from '../data/types'
import { playSave, playShutter, playTick, unlockAudio } from '../lib/audio'
import { useReducedMotion } from '../lib/hooks'
import { ease } from '../lib/motion'
import { shotsForSlots } from '../lib/slots'
import { RESULT_EJECT_MS } from '../lib/wait'
import {
  readMutedPreference,
  useAppStore,
  writeMutedPreference,
} from '../store/useAppStore'

type Stage = 'summary' | 'shoot' | 'select' | 'place' | 'eject' | 'preview'

function stageMotion(reduced: boolean): MotionProps {
  if (reduced) return {}
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.22, ease },
  }
}
type ShootSub = 'count' | 'flash' | 'gap'
type Facing = 'front' | 'back'

export function PhotoboothPage() {
  const { templateId } = useParams()
  const templates = useAppStore((state) => state.templates)
  const user = useAppStore((state) => state.user)
  const template = templates.find((item) => item.id === templateId)
  const backTo = user?.role === 'admin' ? '/admin/templates' : '/templates'

  if (!template) {
    return (
      <Shell backTo={backTo}>
        <div className="flex flex-col gap-4">
          <h1 className="display-section text-ink-inverse">Template not found.</h1>
          <p className="max-w-md text-sm leading-6 text-ink-inverse-muted">
            This template is not in the local list. Go back and pick another one.
          </p>
          <Link to={backTo} className="btn btn-primary w-full sm:w-auto sm:self-start">
            Back to templates
          </Link>
        </div>
      </Shell>
    )
  }

  if (!template.active && user?.role !== 'admin') {
    return (
      <Shell backTo={backTo}>
        <div className="flex flex-col gap-4">
          <h1 className="display-section text-ink-inverse">This template is not active.</h1>
          <p className="max-w-md text-sm leading-6 text-ink-inverse-muted">
            Pick another active template to start a session.
          </p>
          <Link to={backTo} className="btn btn-primary w-full sm:w-auto sm:self-start">
            Back to templates
          </Link>
        </div>
      </Shell>
    )
  }

  return <PhotoboothSession key={template.id} template={template} backTo={backTo} />
}

function Shell({
  backTo,
  children,
}: {
  backTo: string
  children: ReactNode
}) {
  return (
    <div className="on-inverse relative flex min-h-dvh flex-col overflow-x-clip bg-ink text-ink-inverse">
      <header className="border-b border-border-inverse">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Link to={backTo} className="btn btn-inverse-outline px-3">
            <Icon name="back" className="size-5" />
            Back
          </Link>
          <img
            src="/brand/logo/kalamora-symbol-color-reverse.svg"
            alt="Kalamora"
            className="h-7 w-7"
          />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {children}
      </main>
    </div>
  )
}

function PhotoboothSession({
  template,
  backTo,
}: {
  template: Template
  backTo: string
}) {
  const navigate = useNavigate()
  const addPhoto = useAppStore((state) => state.addPhoto)
  const showToast = useAppStore((state) => state.showToast)
  const reducedMotion = useReducedMotion()

  const slotCount = template.slots.length
  const totalShots = shotsForSlots(slotCount)

  const [stage, setStage] = useState<Stage>('summary')
  const [sub, setSub] = useState<ShootSub>('count')
  const [count, setCount] = useState(5)
  const [shotIndex, setShotIndex] = useState(0)
  const [shots, setShots] = useState<DummyShot[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [placements, setPlacements] = useState<Record<string, string>>({})
  const [activePhotoId, setActivePhotoId] = useState<string | null>(null)
  const [facing, setFacing] = useState<Facing>('front')
  const [muted, setMuted] = useState(readMutedPreference)
  const [saving, setSaving] = useState(false)
  const mutedRef = useRef(muted)

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    if (stage !== 'shoot') return
    if (sub === 'count') {
      playTick(mutedRef.current)
      const timer = window.setTimeout(() => {
        if (count > 1) {
          setCount(count - 1)
          return
        }
        const shot: DummyShot = {
          id: `shot-${shotIndex + 1}-${Date.now().toString(36)}`,
          seed: shotIndex + 1 + slotCount * 13,
          index: shotIndex + 1,
        }
        setShots((previous) => [...previous, shot])
        setSub('flash')
        playShutter(mutedRef.current)
      }, 1000)
      return () => window.clearTimeout(timer)
    }
    if (sub === 'flash') {
      const timer = window.setTimeout(() => {
        if (shotIndex + 1 >= totalShots) {
          setStage('select')
        } else {
          setSub('gap')
        }
      }, 100)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setTimeout(() => {
      setShotIndex(shotIndex + 1)
      setCount(5)
      setSub('count')
    }, 2000)
    return () => window.clearTimeout(timer)
  }, [stage, sub, count, shotIndex, totalShots, slotCount])

  useEffect(() => {
    if (stage !== 'eject' || reducedMotion) return
    const timer = window.setTimeout(() => setStage('preview'), RESULT_EJECT_MS)
    return () => window.clearTimeout(timer)
  }, [stage, reducedMotion])

  const selectedShots = selectedIds
    .map((id) => shots.find((shot) => shot.id === id))
    .filter((shot): shot is DummyShot => Boolean(shot))

  const previewShots = template.slots.map((slot) => {
    const id = placements[slot.id]
    if (!id) return null
    return shots.find((shot) => shot.id === id) ?? null
  })

  const resetSession = () => {
    setStage('summary')
    setSub('count')
    setCount(5)
    setShotIndex(0)
    setShots([])
    setSelectedIds([])
    setPlacements({})
    setActivePhotoId(null)
    setSaving(false)
  }

  const startSession = () => {
    unlockAudio()
    resetSession()
    setStage('shoot')
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    mutedRef.current = next
    writeMutedPreference(next)
    if (!next) unlockAudio()
  }

  const toggleSelected = (shotId: string) => {
    setSelectedIds((previous) => {
      if (previous.includes(shotId)) {
        return previous.filter((id) => id !== shotId)
      }
      if (previous.length >= slotCount) return previous
      return [...previous, shotId]
    })
  }

  const handleSlotTap = (slot: Slot) => {
    if (activePhotoId) {
      setPlacements((previous) => {
        const next: Record<string, string> = {}
        for (const [slotId, photoId] of Object.entries(previous)) {
          if (photoId !== activePhotoId) next[slotId] = photoId
        }
        next[slot.id] = activePhotoId
        return next
      })
      setActivePhotoId(null)
      return
    }
    if (placements[slot.id]) {
      setPlacements((previous) => {
        const next = { ...previous }
        delete next[slot.id]
        return next
      })
    }
  }

  const handleSave = () => {
    if (saving) return
    setSaving(true)
    const saved = addPhoto({
      template,
      shots: previewShots.map((shot) =>
        shot ? { id: shot.id, seed: shot.seed, index: shot.index } : null,
      ),
    })
    if (!saved) {
      setSaving(false)
      showToast('Session is not active. Sign in again to save.')
      return
    }
    playSave(mutedRef.current)
    showToast('Saved for 30 days in your private gallery.')
    navigate('/gallery')
  }

  const phaseStatus =
    stage === 'summary'
      ? `Preparing a session with ${template.name}. ${totalShots} shots.`
      : stage === 'shoot'
        ? sub === 'count'
          ? `Shot ${shotIndex + 1} of ${totalShots}. Countdown ${count}.`
          : sub === 'flash'
            ? `Shot ${shotIndex + 1} captured.`
            : '2-second pause.'
        : stage === 'select'
          ? `All shots done. Pick ${slotCount} photos. Selected ${selectedIds.length} of ${slotCount}.`
          : stage === 'place'
            ? activePhotoId
              ? 'Tap a slot to place the photo.'
              : `Fill ${slotCount} slots.`
            : stage === 'eject'
              ? 'Developing your strip…'
              : 'Session result preview.'

  const filledCount = template.slots.filter((slot) => placements[slot.id]).length

  return (
    <div className="on-inverse relative flex min-h-dvh flex-col overflow-x-clip bg-ink text-ink-inverse">
      <header className="border-b border-border-inverse">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <Link to={backTo} className="btn btn-inverse-outline px-3">
            <Icon name="back" className="size-5" />
            Back
          </Link>
          <div className="flex items-center gap-2">
            {stage === 'shoot' && (
              <button
                type="button"
                onClick={() =>
                  setFacing((previous) => (previous === 'front' ? 'back' : 'front'))
                }
                className="btn btn-inverse-outline px-3"
                aria-label={`Camera ${facing}. Switch dummy camera.`}
              >
                <Icon name="flip-camera" className="size-5" />
                <span className="hidden sm:inline">Flip</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleMute}
              className="btn btn-inverse-outline px-3"
              aria-pressed={!muted}
              aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            >
              <Icon name="clock" className="size-5" />
              <span className="hidden sm:inline">{muted ? 'Sound off' : 'Sound on'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border-inverse pb-3">
          <p className="mono-label min-w-0 truncate text-ink-inverse-muted">
            {template.name}
          </p>
          <p className="mono-data text-xs text-ink-inverse-muted">
            {slotCount} {slotCount === 1 ? 'slot' : 'slots'} · {totalShots}{' '}
            {totalShots === 1 ? 'shot' : 'shots'}
          </p>
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {phaseStatus}
        </p>

        {stage === 'summary' && (
          <motion.div
            {...stageMotion(reducedMotion)}
            className="grid flex-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10"
          >
            <div className="order-1 min-w-0 lg:col-span-5">
              <h1 className="display-section text-ink-inverse">{template.name}</h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-ink-inverse-muted">
                Dummy camera for the prototype. A five-second countdown and a
                two-second pause between shots.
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

              <button
                type="button"
                onClick={startSession}
                className="btn btn-primary mt-6 w-full sm:w-auto"
              >
                <Icon name="camera" className="size-5" />
                Start session
              </button>
            </div>

            <div className="order-2 min-w-0 lg:col-span-7">
              <div className="mx-auto w-full max-w-md border-2 border-ink-inverse bg-ink p-1.5 lg:mr-0 lg:ml-auto">
                <TemplateArt
                  image={template.image}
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
        )}

        {stage === 'shoot' && (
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
              {sub === 'gap' ? (
                <div className="flex h-full w-full flex-col items-center justify-center gap-3 border border-dashed border-border-inverse p-5 text-center">
                  <div className="aspect-[4/5] w-24 overflow-hidden border-2 border-ink-inverse sm:w-28">
                    <DummyPhoto
                      shot={
                        shots[shots.length - 1] ?? {
                          seed: 1,
                          index: 1,
                        }
                      }
                    />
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
                    className="pointer-events-none absolute inset-0 text-border-inverse"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-x-6 top-1/2 h-px bg-border-inverse" />
                    <span className="absolute inset-y-6 left-1/2 w-px bg-border-inverse" />
                  </div>
                  <div className="relative flex flex-col items-center gap-3 px-4 text-center">
                    <Icon name="camera" className="size-12 text-ink-inverse-muted" />
                    <p className="mono-label text-ink-inverse-muted">
                      Dummy camera preview
                    </p>
                  </div>
                  {sub !== 'flash' && (
                    <div className="absolute inset-x-0 bottom-5 flex flex-col items-center gap-3">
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
        )}

        {stage === 'select' && (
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
                      onClick={() => toggleSelected(shot.id)}
                      aria-pressed={selected}
                      aria-label={`Photo ${shot.index}${selected ? `, selected ${order}` : ', not selected'}`}
                      className={`relative block w-full overflow-hidden border-2 text-left ${
                        selected ? 'border-accent' : 'border-ink-inverse'
                      }`}
                    >
                      <div className="aspect-[4/5] w-full">
                        <DummyPhoto shot={shot} />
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
                onClick={() => {
                  setPlacements({})
                  setActivePhotoId(null)
                  setStage('place')
                }}
                className="btn btn-primary w-full whitespace-nowrap sm:w-auto"
              >
                Arrange slots
              </button>
            </div>
          </div>
        )}

        {stage === 'place' && (
          <PlaceStage
            template={template}
            shots={shots}
            selectedShots={selectedShots}
            placements={placements}
            activePhotoId={activePhotoId}
            filledCount={filledCount}
            onSelectPhoto={(shotId) =>
              setActivePhotoId((previous) => (previous === shotId ? null : shotId))
            }
            onSlotTap={handleSlotTap}
            onContinue={() => setStage(reducedMotion ? 'preview' : 'eject')}
          />
        )}

        {stage === 'eject' && (
          <EjectStage template={template} shots={previewShots} />
        )}

        {stage === 'preview' && (
          <div className="grid flex-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <h1 className="display-section text-ink-inverse">Session result</h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-ink-inverse-muted">
                Check the arrangement. Once saved, the photo goes to your private
                gallery for 30 days.
              </p>

              <dl className="mt-6 divide-y divide-border-inverse border-y border-border-inverse text-sm">
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Template</dt>
                  <dd className="font-medium">{template.name}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2">
                  <dt className="text-ink-inverse-muted">Slots filled</dt>
                  <dd className="mono-data font-medium">
                    {filledCount} of {template.slots.length}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="btn btn-primary w-full"
                >
                  <Icon name="save" className="size-5" />
                  {saving ? 'Saving…' : 'Save to gallery'}
                </button>
                <button
                  type="button"
                  onClick={resetSession}
                  disabled={saving}
                  className="btn btn-inverse-outline w-full"
                >
                  Restart session
                </button>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <div className="mx-auto w-full max-w-sm border-2 border-ink-inverse bg-ink p-1.5 lg:mr-0 lg:ml-auto">
                <TemplateArt
                  image={template.image}
                  width={template.width}
                  height={template.height}
                  slots={template.slots}
                  shots={previewShots}
                  animateSlots
                  framed={false}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

interface EjectStageProps {
  template: Template
  shots: Array<DummyShot | null>
}

function EjectStage({ template, shots }: EjectStageProps) {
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
                image={template.image}
                width={template.width}
                height={template.height}
                slots={template.slots}
                shots={shots}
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

interface PlaceStageProps {
  template: Template
  shots: DummyShot[]
  selectedShots: DummyShot[]
  placements: Record<string, string>
  activePhotoId: string | null
  filledCount: number
  onSelectPhoto: (shotId: string) => void
  onSlotTap: (slot: Slot) => void
  onContinue: () => void
}

function PlaceStage({
  template,
  shots,
  selectedShots,
  placements,
  activePhotoId,
  filledCount,
  onSelectPhoto,
  onSlotTap,
  onContinue,
}: PlaceStageProps) {
  const slotBorder = 'border-ink-inverse'
  const slotText = 'text-ink-inverse'
  const placedIds = new Set(Object.values(placements))
  const activeShot = selectedShots.find((shot) => shot.id === activePhotoId)

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-inverse pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold sm:text-3xl">
            Place photos in slots
          </h1>
          <p className="mt-1 max-w-xl text-sm text-ink-inverse-muted">
            Tap a photo, then tap a slot. Tap a filled slot to clear it.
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
            <TemplateBackground image={template.image} />
            {template.slots.map((slot, index) => {
              const photoId = placements[slot.id]
              const shot = photoId
                ? shots.find((item) => item.id === photoId) ?? null
                : null
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => onSlotTap(slot)}
                  aria-label={`Slot ${index + 1}${
                    shot ? ` with photo ${shot.index}` : ' empty'
                  }`}
                  className={`absolute overflow-hidden border-2 text-left ${
                    shot ? slotBorder : `border-dashed ${slotBorder}`
                  }`}
                  style={{
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    width: `${slot.w}%`,
                    height: `${slot.h}%`,
                  }}
                >
                  {shot ? (
                    <div key={shot.id} className="slot-snap h-full w-full">
                      <DummyPhoto shot={shot} />
                    </div>
                  ) : (
                    <span
                      className={`mono-data absolute left-1.5 top-1.5 text-xs font-semibold ${slotText}`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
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
                      <DummyPhoto shot={shot} />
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
