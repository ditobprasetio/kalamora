import { Link } from 'react-router'
import { Icon } from '../components/Icon'
import { TemplateArt } from '../components/TemplateArt'
import { Reveal, Stagger, StaggerLi } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { shotsForSlots } from '../lib/slots'
import { useAppStore } from '../store/useAppStore'

export function TemplatesPage() {
  const user = useAppStore((state) => state.user)
  const templates = useAppStore((state) => state.templates)
  const activeTemplates = templates.filter((template) => template.active)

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
              {activeTemplates.length.toString().padStart(2, '0')}
            </p>
          </div>
        </Reveal>
      </section>

      {activeTemplates.length === 0 ? (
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
          <Stagger>
            <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {activeTemplates.map((template, index) => {
              const slotCount = template.slots.length
              const shotCount = shotsForSlots(slotCount)
              return (
                <StaggerLi key={template.id} className="flex min-w-0 flex-col border-t-2 border-ink pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-2xl font-semibold leading-none text-accent-strong">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="mono-data border border-ink px-2 py-0.5 text-xs">
                      {slotCount} {slotCount === 1 ? 'slot' : 'slots'}
                    </span>
                  </div>
                  <div className="mt-3 border-2 border-ink bg-surface-raised p-1.5">
                    <TemplateArt
                      image={template.image}
                      width={template.width}
                      height={template.height}
                      slots={template.slots}
                      framed={false}
                      className="border border-border-subtle"
                    />
                  </div>
                  <div className="flex flex-1 flex-col pt-4">
                    <h3 className="text-xl font-semibold leading-snug">
                      {template.name}
                    </h3>
                    <p className="mt-1 text-sm text-ink-muted">
                      {shotCount} {shotCount === 1 ? 'shot' : 'shots'}. 5-second
                      countdown, 2-second gap.
                    </p>
                    <Link
                      to={`/photobooth/${template.id}`}
                      className="btn btn-primary mt-4 w-full"
                    >
                      <Icon name="camera" className="size-5" />
                      Start photobooth
                    </Link>
                  </div>
                </StaggerLi>
              )
            })}
            </ul>
          </Stagger>
        </section>
      )}
    </div>
  )
}
