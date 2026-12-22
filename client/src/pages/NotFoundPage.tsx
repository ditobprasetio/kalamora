import { Link } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines, TechnicalOrbit } from '../components/Technical'
import { useAppStore } from '../store/useAppStore'

export function NotFoundPage() {
  const user = useAppStore((state) => state.user)
  const homePath = user
    ? user.role === 'admin'
      ? '/admin/templates'
      : '/templates'
    : '/login'

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-surface text-ink">
      <GridLines className="text-border-subtle" />

      <header className="relative z-10 border-b-2 border-ink bg-surface">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Kalamora home"
            className="inline-flex min-h-11 items-center"
          >
            <BrandLogo variant="lockup" className="h-7 sm:h-8" />
          </Link>
          <p className="mono-label self-center text-ink-muted">Error · 404</p>
        </div>
      </header>

      <main className="relative mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-16">
        <section className="min-w-0 lg:col-span-7">
          <p className="font-mono text-[clamp(5.5rem,22vw,12rem)] font-semibold leading-[0.82] tracking-[-0.06em] text-accent-strong">
            404
          </p>
          <SplitReveal
            as="h1"
            text="Page not found."
            className="display-section mt-4 text-ink"
            trigger="mount"
          />
          <p className="mt-4 max-w-lg text-base leading-7 text-ink-muted">
            The address you opened doesn’t exist or has moved. Head back to the
            Kalamora home page.
          </p>
          <div className="mt-7 flex flex-col gap-2 sm:flex-row">
            <Link to={homePath} className="btn btn-primary w-full sm:w-auto">
              Back to home
            </Link>
            {!user && (
              <Link to="/register" className="btn btn-secondary w-full sm:w-auto">
                Create an account
              </Link>
            )}
          </div>
        </section>

        <div className="relative flex min-h-56 items-center justify-center lg:col-span-5">
          <TechnicalOrbit className="h-56 w-56 text-border sm:h-72 sm:w-72" />
          <div className="absolute border-2 border-ink bg-surface px-4 py-3 text-center">
            <p className="mono-data text-sm font-semibold text-ink">
              Check the address
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t-2 border-ink bg-surface">
        <div className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
          <p className="mono-label text-ink-muted">A pause, turned into a photo.</p>
        </div>
      </footer>
    </div>
  )
}
