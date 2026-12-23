import { useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { toTemplateError } from '../api/errors'
import { BrandLoader } from '../components/BrandLoader'
import { Icon } from '../components/Icon'
import { TemplateFrame } from '../components/TemplateArt'
import { Reveal } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { useReducedMotion } from '../lib/hooks'
import { queryKeys } from '../lib/queryClient'
import { shotsForSlots } from '../lib/slots'
import { fetchActiveTemplates } from '../lib/templateQueries'
import { useAppStore } from '../store/useAppStore'

function circularOffset(index: number, activeIndex: number, count: number): number {
  if (count <= 1) return 0
  const half = Math.floor(count / 2)
  return ((index - activeIndex + half + count) % count) - half
}

export function TemplatesPage() {
  const user = useAppStore((state) => state.user)
  const templatesQuery = useQuery({
    queryKey: queryKeys.templates.active,
    queryFn: fetchActiveTemplates,
  })
  const activeTemplates = templatesQuery.data ?? []
  const reducedMotion = useReducedMotion()
  const [activeIndex, setActiveIndex] = useState(0)
  const templateCount = activeTemplates.length
  const safeIndex = templateCount === 0 ? 0 : Math.min(activeIndex, templateCount - 1)
  const activeTemplate = activeTemplates[safeIndex]

  const goTo = (index: number) => {
    if (templateCount < 2) return
    setActiveIndex(((index % templateCount) + templateCount) % templateCount)
  }

  const step = (delta: number) => {
    if (templateCount < 2) return
    setActiveIndex((current) => {
      const base = Math.min(current, templateCount - 1)
      return (base + delta + templateCount) % templateCount
    })
  }

  const slotCount = activeTemplate?.slots.length ?? 0
  const shotCount = shotsForSlots(slotCount)

  return (
    <div className="flex flex-col gap-8">
      <section className="relative isolate overflow-hidden border-b-2 border-ink pb-6">
        <GridLines className="text-border-subtle" />
        <Reveal className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 max-w-2xl">
            <SplitReveal
              as="h1"
              text={`Hi, ${user?.username ?? ''}.`}
              className="display-section text-ink"
              trigger="mount"
            />
            <p className="mt-4 max-w-xl text-ink-muted">
              A pause, turned into a photo. Pick a template, then start a photobooth
              session. Each template sets the slot count and number of shots.
            </p>
          </div>
          <div className="border-l-2 border-ink pl-4">
            <p className="mono-label text-ink-muted">Active</p>
            <p className="font-mono text-5xl font-semibold leading-none sm:text-6xl">
              {templatesQuery.data
                ? activeTemplates.length.toString().padStart(2, '0')
                : '--'}
            </p>
          </div>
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
        <section aria-labelledby="template-list-title">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-border-subtle pb-3">
            <h2 id="template-list-title" className="text-xl font-semibold">
              Active templates
            </h2>
            <p className="mono-data text-sm text-ink-muted">
              {activeTemplates.length.toString().padStart(2, '0')}{' '}
              {activeTemplates.length === 1 ? 'template' : 'templates'}
            </p>
          </div>

          {activeTemplate && (
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="flex min-w-0 flex-col gap-4 lg:col-span-5">
                <div
                  role="group"
                  aria-roledescription="carousel"
                  aria-label="Active template cards"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowLeft') {
                      event.preventDefault()
                      step(-1)
                    } else if (event.key === 'ArrowRight') {
                      event.preventDefault()
                      step(1)
                    }
                  }}
                  className="relative mx-auto aspect-[4/5] w-full max-w-[280px] touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)] sm:max-w-[340px]"
                >
                  {activeTemplates.map((template, index) => {
                    const offset = circularOffset(index, safeIndex, templateCount)
                    const distance = Math.abs(offset)
                    const visible = distance <= 2
                    const isActive = index === safeIndex
                    return (
                      <motion.div
                        key={template.id}
                        aria-hidden={!isActive}
                        drag={isActive && templateCount > 1 ? 'x' : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.16}
                        dragMomentum={false}
                        onDragEnd={(_, info) => {
                          if (templateCount < 2) return
                          if (info.offset.x < -48 || info.velocity.x < -400) step(1)
                          else if (info.offset.x > 48 || info.velocity.x > 400) step(-1)
                        }}
                        animate={{
                          x: offset * 26,
                          y: Math.min(distance, 2) * 10,
                          scale: 1 - Math.min(distance, 2) * 0.05,
                          rotate: offset * 2,
                          opacity: visible ? 1 : 0,
                        }}
                        transition={
                          reducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 280, damping: 32 }
                        }
                        style={{
                          zIndex: 30 - distance,
                          pointerEvents: isActive ? 'auto' : 'none',
                          cursor: isActive && templateCount > 1 ? 'grab' : 'default',
                        }}
                        className="absolute inset-0 touch-pan-y"
                      >
                        <TemplateFrame
                          image={template.imageUrl}
                          width={template.width}
                          height={template.height}
                          slots={template.slots}
                          framed={false}
                          frameAspect={4 / 5}
                          frameClassName="h-full w-full border-2 border-ink"
                        />
                      </motion.div>
                    )
                  })}
                </div>

                {templateCount > 1 && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => step(-1)}
                      aria-label="Previous template"
                      className="mono-data inline-flex min-h-11 min-w-11 items-center justify-center border-2 border-ink bg-surface px-3 text-xs text-ink hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
                    >
                      Prev
                    </button>
                    <div
                      role="group"
                      aria-label="Template index"
                      className="flex flex-wrap items-center justify-center gap-1"
                    >
                      {activeTemplates.map((template, index) => (
                        <button
                          key={template.id}
                          type="button"
                          onClick={() => goTo(index)}
                          aria-label={`Show template ${index + 1}: ${template.name}`}
                          aria-pressed={index === safeIndex}
                          className={`mono-data inline-flex min-h-11 min-w-11 items-center justify-center border-2 px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)] ${
                            index === safeIndex
                              ? 'border-ink bg-ink text-ink-inverse'
                              : 'border-border bg-surface text-ink hover:border-ink'
                          }`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => step(1)}
                      aria-label="Next template"
                      className="mono-data inline-flex min-h-11 min-w-11 items-center justify-center border-2 border-ink bg-surface px-3 text-xs text-ink hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-col border-2 border-ink bg-surface p-5 sm:p-6 lg:col-span-7">
                <div className="flex items-baseline justify-between gap-3 border-b border-border-subtle pb-3">
                  <p className="mono-label text-ink-muted">Template</p>
                  <p className="mono-data text-sm text-ink-muted">
                    {String(safeIndex + 1).padStart(2, '0')} /{' '}
                    {String(templateCount).padStart(2, '0')}
                  </p>
                </div>
                <h3 className="mt-4 break-words text-2xl font-semibold leading-tight sm:text-3xl">
                  {activeTemplate.name}
                </h3>
                <dl className="mt-5 grid grid-cols-2 border-y border-border-subtle text-xs">
                  <div className="py-3 pr-3">
                    <dt className="text-ink-muted">Slots</dt>
                    <dd className="mono-data mt-1 text-lg text-ink">
                      {slotCount.toString().padStart(2, '0')}
                    </dd>
                  </div>
                  <div className="border-l border-border-subtle py-3 pl-3">
                    <dt className="text-ink-muted">Shots</dt>
                    <dd className="mono-data mt-1 text-lg text-ink">
                      {shotCount.toString().padStart(2, '0')}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-sm leading-6 text-ink-muted">
                  Each session takes {shotCount} {shotCount === 1 ? 'shot' : 'shots'}{' '}
                  to fill {slotCount} {slotCount === 1 ? 'slot' : 'slots'}.
                </p>
                <Link
                  to={`/photobooth/${activeTemplate.id}`}
                  className="btn btn-primary mt-6 w-full sm:self-start"
                >
                  <Icon name="camera" className="size-5" />
                  Start photobooth
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
