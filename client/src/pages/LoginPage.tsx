import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { Reveal, Stagger, StaggerItem } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { DEMO_PASSWORD } from '../data/seed'
import { wait } from '../lib/wait'
import { useAppStore } from '../store/useAppStore'

export function LoginPage() {
  const user = useAppStore((state) => state.user)
  const login = useAppStore((state) => state.login)
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return (
      <Navigate to={user.role === 'admin' ? '/admin/templates' : '/templates'} replace />
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    setError('')
    if (!username.trim() || !password) {
      setError('Username and password are required.')
      return
    }
    setSubmitting(true)
    await wait(450)
    const result = login(username, password, remember)
    if (!result.ok) {
      setSubmitting(false)
      setError(result.error ?? 'Sign-in failed. Try again.')
      return
    }
    const nextUser = useAppStore.getState().user
    navigate(nextUser?.role === 'admin' ? '/admin/templates' : '/templates', {
      replace: true,
    })
  }

  const fillDemo = (name: string) => {
    setUsername(name)
    setPassword(DEMO_PASSWORD)
    setError('')
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-surface text-ink">
      <header className="relative z-10 border-b-2 border-ink bg-surface">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Kalamora home"
            className="inline-flex min-h-11 items-center"
          >
            <BrandLogo variant="lockup" className="h-6 sm:h-8" />
          </Link>
          <Link
            to="/register"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium underline decoration-2 underline-offset-4"
          >
            Create account
          </Link>
        </div>
      </header>

      <main className="relative isolate flex flex-1 flex-col">
        <GridLines className="text-border-subtle" />
        <div className="relative mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-16">
          <section className="flex flex-col lg:col-span-5">
            <Reveal className="flex flex-col">
            <SplitReveal
              as="h1"
              text="Sign in to Kalamora."
              className="display-section max-w-lg text-ink"
              trigger="mount"
            />
            <p className="mt-5 max-w-md text-base leading-7 text-ink-muted">
              A pause, turned into a photo. Pick up your private gallery and start a
              new session when you are ready.
            </p>

            <div className="mt-8 grid max-w-md grid-cols-2 border-2 border-ink bg-surface-inverse text-ink-inverse">
              <div className="border-r border-border-inverse p-4 sm:p-5">
                <p className="font-mono text-5xl font-semibold leading-none text-accent">
                  30<span className="text-2xl">d</span>
                </p>
                <p className="mono-label mt-3 text-ink-inverse-muted">Private gallery</p>
              </div>
              <div className="p-4 sm:p-5">
                <p className="font-mono text-5xl font-semibold leading-none text-ink-inverse">
                  1-6
                </p>
                <p className="mono-label mt-3 text-ink-inverse-muted">Frames per layout</p>
              </div>
              <div className="col-span-2 flex items-center gap-3 border-t border-border-inverse p-4 sm:px-5">
                <span className="h-1 w-10 shrink-0 bg-accent" aria-hidden="true" />
                <p className="mono-label text-ink-inverse-muted">
                  Pick a layout, take your shots, and keep the finished strip for 30 days.
                </p>
              </div>
            </div>

            </Reveal>
          </section>

          <section aria-labelledby="login-form-title" className="min-w-0 lg:col-span-7">
            <Reveal delay={0.06}>
            <div className="border-2 border-ink bg-surface">
              <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-2.5 sm:px-6">
                <h2 id="login-form-title" className="mono-label text-ink">
                  Sign in
                </h2>
              </div>

              <div className="p-4 sm:p-6 lg:p-8">
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  {error && (
                    <p
                      role="alert"
                      className="border-2 border-danger bg-surface px-3 py-2 text-sm font-medium text-danger"
                    >
                      {error}
                    </p>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="login-username" className="label">
                      Username
                    </label>
                    <input
                      id="login-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      className="input"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="login-password" className="label">
                      Password
                    </label>
                    <input
                      id="login-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      className="input"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                    />
                  </div>

                  <label className="flex min-h-11 cursor-pointer items-center gap-3 border border-border-subtle bg-surface-raised px-3 py-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="size-4 accent-[var(--color-accent-strong)]"
                    />
                    Remember me on this device
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    aria-busy={submitting}
                    className="btn btn-primary mt-2 w-full"
                  >
                    {submitting ? 'Signing in…' : 'Sign in'}
                  </button>
                </form>

                <p className="mt-5 border-t border-border-subtle pt-4 text-sm text-ink-muted">
                  New to Kalamora?{' '}
                  <Link
                    to="/register"
                    className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-2 underline-offset-4"
                  >
                    Create an account
                  </Link>
                </p>
              </div>
            </div>
            </Reveal>

            <Reveal delay={0.12}>
            <section
              aria-labelledby="demo-accounts-title"
              className="mt-5 border-2 border-ink bg-surface-inverse p-4 text-ink-inverse sm:p-6"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="demo-accounts-title" className="mono-label text-ink-inverse-muted">
                  Demo accounts
                </h2>
                <p className="text-sm text-ink-inverse-muted">
                  Demo password:{' '}
                  <code className="mono-data text-lg font-semibold text-ink-inverse sm:text-xl">
                    {DEMO_PASSWORD}
                  </code>
                </p>
              </div>
              <Stagger className="mt-4 grid gap-2 sm:grid-cols-2">
                <StaggerItem>
                <button
                  type="button"
                  onClick={() => fillDemo('rani')}
                  className="btn btn-inverse-outline w-full justify-between px-3"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="mono-label text-ink-inverse-muted">User</span>
                    <span
                      className="h-3 w-px bg-border-inverse"
                      aria-hidden="true"
                    />
                    <span>rani</span>
                  </span>
                  <span className="mono-label text-ink-inverse-muted">Fill</span>
                </button>
                </StaggerItem>
                <StaggerItem>
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="btn btn-inverse-outline w-full justify-between px-3"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="mono-label text-ink-inverse-muted">Admin</span>
                    <span
                      className="h-3 w-px bg-border-inverse"
                      aria-hidden="true"
                    />
                    <span>admin</span>
                  </span>
                  <span className="mono-label text-ink-inverse-muted">Fill</span>
                </button>
                </StaggerItem>
              </Stagger>
            </section>
            </Reveal>
          </section>
        </div>
      </main>

      <footer className="relative z-10 border-t-2 border-ink bg-surface">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
          <p className="text-xs text-ink-muted">
            Prototype data stays in this browser. No connection to a server.
          </p>
          <p className="mono-label text-ink-muted">A pause, turned into a photo.</p>
        </div>
      </footer>
    </div>
  )
}
