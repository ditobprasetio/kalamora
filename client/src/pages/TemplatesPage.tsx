import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { toTemplateError } from '../api/errors'
import { BrandLoader } from '../components/BrandLoader'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { TemplateFrame } from '../components/TemplateArt'
import { GridLines } from '../components/Technical'
import { useReducedMotion } from '../lib/hooks'
import { ease } from '../lib/motion'
import { queryKeys } from '../lib/queryClient'
import { shotsForSlots } from '../lib/slots'
import { fetchActiveTemplates } from '../lib/templateQueries'
import { useAppStore } from '../store/useAppStore'

const COPIES = 5

function slideFraction(viewportWidth: number): number {
  if (viewportWidth < 480) return 0.64
  if (viewportWidth < 640) return 0.52
  if (viewportWidth < 900) return 0.46
  return 0.36
}

interface DragState {
  pointerId: number
  startX: number
  startScrollLeft: number
  startIndex: number
  moved: boolean
}

export function TemplatesPage() {
  const user = useAppStore((state) => state.user)
  const templatesQuery = useQuery({
    queryKey: queryKeys.templates.active,
    queryFn: fetchActiveTemplates,
  })
  const activeTemplates = templatesQuery.data ?? []
  const count = activeTemplates.length
  const reducedMotion = useReducedMotion()
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const scrollTargetRef = useRef<number | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const physicalRef = useRef(0)
  const lastCountRef = useRef(0)
  const [viewportWidth, setViewportWidth] = useState(0)
  const [physicalIndex, setPhysicalIndex] = useState(0)

  const loopSlides =
    count > 1
      ? Array.from({ length: COPIES }, (_, copy) =>
          activeTemplates.map((template, index) => ({
            template,
            key: `${copy}-${index}-${template.id}`,
            physicalIndex: copy * count + index,
          })),
        ).flat()
      : activeTemplates.map((template, index) => ({
          template,
          key: `single-${index}-${template.id}`,
          physicalIndex: index,
        }))
  const centerBase = count > 1 ? Math.floor(COPIES / 2) * count : 0
  const activeIndex = count > 0 ? ((physicalIndex % count) + count) % count : 0
  const activeTemplate = count > 0 ? activeTemplates[activeIndex] : undefined
  const slideWidth =
    viewportWidth === 0
      ? 0
      : Math.round(viewportWidth * slideFraction(viewportWidth))
  const pad = viewportWidth === 0 ? 0 : (viewportWidth - slideWidth) / 2

  useLayoutEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const update = () => setViewportWidth(viewport.clientWidth)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [count])

  useLayoutEffect(() => {
    if (count === 0 || slideWidth === 0) return
    const track = trackRef.current
    if (!track) return
    track.style.scrollSnapType = 'none'
    if (lastCountRef.current !== count) {
      lastCountRef.current = count
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current)
        settleTimerRef.current = null
      }
      scrollTargetRef.current = null
      physicalRef.current = centerBase
      setPhysicalIndex(centerBase)
      track.scrollLeft = centerBase * slideWidth
    } else {
      track.scrollLeft = physicalRef.current * slideWidth
    }
    const frame = window.requestAnimationFrame(() => {
      track.style.scrollSnapType = ''
    })
    return () => {
      window.cancelAnimationFrame(frame)
      track.style.scrollSnapType = ''
    }
  }, [count, slideWidth, centerBase])

  useEffect(
    () => () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current)
      }
    },
    [],
  )

  const commitPhysical = (next: number) => {
    physicalRef.current = next
    setPhysicalIndex(next)
  }

  const normalizeLoop = (index: number) => {
    if (count <= 1) return
    const track = trackRef.current
    if (!track || slideWidth === 0) return
    if (index >= centerBase && index <= centerBase + count - 1) return
    const templateIndex = ((index % count) + count) % count
    const next = centerBase + templateIndex
    track.style.scrollSnapType = 'none'
    track.scrollLeft = next * slideWidth
    window.requestAnimationFrame(() => {
      track.style.scrollSnapType = ''
    })
    scrollTargetRef.current = null
    commitPhysical(next)
  }

  const scrollToPhysical = (index: number) => {
    const track = trackRef.current
    if (!track || slideWidth === 0) return
    scrollTargetRef.current = index
    track.scrollTo({
      left: index * slideWidth,
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }

  const go = (delta: number) => {
    if (count <= 1 || slideWidth === 0) return
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
    const loopLength = loopSlides.length
    let next = physicalRef.current + delta
    if (next < 0) next += loopLength
    else if (next >= loopLength) next -= loopLength
    commitPhysical(next)
    scrollToPhysical(next)
  }

  const handleScroll = () => {
    if (dragRef.current) return
    const track = trackRef.current
    if (!track || slideWidth === 0 || count === 0) return
    const target = scrollTargetRef.current
    if (target !== null) {
      if (Math.abs(track.scrollLeft - target * slideWidth) < 2) {
        scrollTargetRef.current = null
        normalizeLoop(target)
      }
      return
    }
    const loopLength = loopSlides.length
    const nearest = Math.max(
      0,
      Math.min(loopLength - 1, Math.round(track.scrollLeft / slideWidth)),
    )
    if (nearest !== physicalRef.current) commitPhysical(nearest)
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null
      normalizeLoop(physicalRef.current)
    }, 140)
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(1)
    }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (count <= 1 || event.pointerType !== 'mouse' || event.button !== 0) return
    const track = event.currentTarget
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
    scrollTargetRef.current = null
    track.style.scrollSnapType = 'none'
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      startIndex: physicalRef.current,
      moved: false,
    }
    track.setPointerCapture(event.pointerId)
    track.focus({ preventScroll: true })
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || event.pointerId !== drag.pointerId) return
    const dx = event.clientX - drag.startX
    if (!drag.moved && Math.abs(dx) > 6) drag.moved = true
    if (!drag.moved) return
    event.preventDefault()
    event.currentTarget.scrollLeft = drag.startScrollLeft - dx
  }

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || event.pointerId !== drag.pointerId) return
    const track = event.currentTarget
    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId)
    }
    dragRef.current = null
    track.style.scrollSnapType = ''
    if (!drag.moved) return
    const delta = drag.startScrollLeft - track.scrollLeft
    const threshold = Math.max(32, slideWidth * 0.16)
    let next = drag.startIndex
    if (delta > threshold) next += 1
    else if (delta < -threshold) next -= 1
    if (next !== drag.startIndex) commitPhysical(next)
    scrollToPhysical(next)
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-5">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-3 sm:pb-4">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative min-w-0">
          <SplitReveal
            as="h1"
            text={`Hi, ${user?.username ?? ''}.`}
            className="display-section text-ink"
            trigger="mount"
          />
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted sm:text-base">
            A pause, turned into a photo. Pick a template, then start a photobooth
            session.
          </p>
        </Reveal>
      </section>

      {templatesQuery.isPending ? (
        <section
          aria-label="Loading templates"
          className="relative isolate flex min-h-56 items-center justify-center overflow-hidden border-2 border-ink bg-surface-raised p-6"
        >
          <GridLines className="text-border-subtle" />
          <BrandLoader label="Loading templates" />
        </section>
      ) : templatesQuery.isError ? (
        <section
          role="alert"
          className="relative isolate overflow-hidden border-2 border-ink bg-surface-raised p-6 sm:p-8"
        >
          <GridLines className="text-border-subtle" />
          <div className="relative flex flex-col items-start gap-4">
            <h2 className="text-2xl font-semibold leading-tight">
              Could not load templates.
            </h2>
            <p className="max-w-md text-sm leading-6 text-ink-muted">
              {toTemplateError(templatesQuery.error, 'load')}
            </p>
            <button
              type="button"
              onClick={() => void templatesQuery.refetch()}
              disabled={templatesQuery.isFetching}
              aria-busy={templatesQuery.isFetching}
              className="btn btn-primary min-h-11 w-full min-w-0 sm:w-auto"
            >
              {templatesQuery.isFetching ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        </section>
      ) : activeTemplates.length === 0 ? (
        <section className="relative isolate overflow-hidden border-2 border-ink bg-surface-inverse text-ink-inverse">
          <GridLines className="text-surface-inverse-raised" />
          <div className="relative grid gap-6 p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
            <div className="min-w-0 lg:col-span-7">
              <p className="font-mono text-6xl font-semibold leading-none text-accent sm:text-7xl">
                00
              </p>
              <SplitReveal
                as="h2"
                text="No active templates yet."
                className="mt-4 text-2xl font-semibold sm:text-3xl"
              />
              <p className="mt-2 max-w-md text-sm leading-6 text-ink-inverse-muted">
                Ask an admin to activate a template first.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div
                className="mx-auto grid w-full max-w-xs grid-cols-2 gap-2 border-2 border-border-inverse p-3"
                aria-hidden="true"
              >
                {[1, 2, 3, 4].map((item) => (
                  <div
                    key={item}
                    className="flex aspect-[4/5] items-end border border-dashed border-border-inverse p-2"
                  >
                    <span className="mono-data text-xs text-ink-inverse-muted">
                      {String(item).padStart(2, '0')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="template-carousel-title"
          className="flex w-full min-w-0 flex-col gap-2 sm:gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-2">
            <h2
              id="template-carousel-title"
              className="text-base font-semibold sm:text-lg"
            >
              Active templates
            </h2>
            <p className="mono-data text-xs text-ink-muted sm:text-sm">
              {count} {count === 1 ? 'template' : 'templates'}
            </p>
          </div>

          <div ref={viewportRef} className="relative w-full min-w-0">
            <div
              ref={trackRef}
              role="region"
              aria-roledescription="carousel"
              aria-label="Active templates carousel"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              onScroll={handleScroll}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              onTouchStart={() => {
                scrollTargetRef.current = null
                if (settleTimerRef.current !== null) {
                  window.clearTimeout(settleTimerRef.current)
                  settleTimerRef.current = null
                }
              }}
              onDragStart={(event) => event.preventDefault()}
              style={{
                paddingLeft: pad,
                paddingRight: pad,
                scrollbarWidth: 'none',
              }}
              className="flex w-full min-w-0 cursor-grab snap-x snap-mandatory select-none overflow-x-auto overscroll-x-contain rounded-brand active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] [&::-webkit-scrollbar]:hidden"
            >
              {loopSlides.map(({ template, key, physicalIndex: slideIndex }) => {
                const isActive = slideIndex === physicalIndex
                const logicalIndex = ((slideIndex % count) + count) % count
                return (
                  <div
                    key={key}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`Template ${logicalIndex + 1} of ${count}: ${template.name}`}
                    aria-hidden={isActive ? undefined : true}
                    style={{ width: slideWidth > 0 ? slideWidth : undefined }}
                    className="flex w-full shrink-0 snap-center items-start justify-center px-1 [scroll-snap-stop:always]"
                  >
                    <div
                      onDragStart={(event) => event.preventDefault()}
                      className={`mx-auto w-full max-w-[230px] border-2 border-ink bg-surface p-1.5 transition-[transform,opacity] duration-200 motion-reduce:transition-none sm:max-w-[260px] sm:p-2 lg:max-w-[300px] xl:max-w-[320px] ${
                        isActive ? 'scale-100 opacity-100' : 'scale-95 opacity-60'
                      }`}
                    >
                      <TemplateFrame
                        image={template.imageUrl}
                        width={template.width}
                        height={template.height}
                        slots={template.slots}
                        framed={false}
                        frameAspect={4 / 5}
                        frameClassName="border border-border-subtle"
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              disabled={count <= 1}
              aria-label="Previous template"
              className="btn btn-secondary min-h-11 min-w-11 shrink-0 px-3"
            >
              <Icon name="back" className="size-5" />
              <span className="hidden sm:inline">Previous</span>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              disabled={count <= 1}
              aria-label="Next template"
              className="btn btn-secondary min-h-11 min-w-11 shrink-0 px-3"
            >
              <span className="hidden sm:inline">Next</span>
              <Icon name="back" className="size-5 rotate-180" />
            </button>
          </div>

          {activeTemplate && (
            <div className="w-full border-2 border-ink bg-surface">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTemplate.id}
                  initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease }}
                  className="flex min-w-0 flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-4"
                >
                  <div className="min-w-0">
                    <h3 className="min-w-0 break-words text-lg font-semibold leading-snug text-ink sm:text-xl">
                      {activeTemplate.name}
                    </h3>
                    <p className="mono-data mt-1 text-xs text-ink-muted">
                      {activeTemplate.slots.length}{' '}
                      {activeTemplate.slots.length === 1 ? 'slot' : 'slots'} ·{' '}
                      {shotsForSlots(activeTemplate.slots.length)}{' '}
                      {shotsForSlots(activeTemplate.slots.length) === 1
                        ? 'shot'
                        : 'shots'}
                    </p>
                  </div>
                  <Link
                    to={`/photobooth/${activeTemplate.id}`}
                    className="btn btn-primary min-h-11 w-full shrink-0 sm:w-auto"
                  >
                    <Icon name="camera" className="size-5" />
                    Start photobooth
                  </Link>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
