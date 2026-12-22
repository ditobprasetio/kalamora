import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { Icon } from '../components/Icon'
import { Reveal } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { wait } from '../lib/wait'
import { useAppStore } from '../store/useAppStore'

function passwordChecks(password: string) {
  return {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    number: /\d/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  }
}

const checkLabels: Array<{ key: keyof ReturnType<typeof passwordChecks>; label: string }> = [
  { key: 'length', label: 'At least 8 characters' },
  { key: 'upper', label: 'One uppercase letter' },
  { key: 'number', label: 'One number' },
  { key: 'symbol', label: 'One symbol' },
]

export function RegisterPage() {
  const user = useAppStore((state) => state.user)
  const register = useAppStore((state) => state.register)
  const showToast = useAppStore((state) => state.showToast)
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{
    username?: string
    email?: string
    password?: string
    general?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return (
      <Navigate to={user.role === 'admin' ? '/admin/templates' : '/templates'} replace />
    )
  }

  const checks = passwordChecks(password)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const nextErrors: typeof errors = {}
    const cleanUsername = username.trim()
    const cleanEmail = email.trim()

    if (cleanUsername.length < 3) {
      nextErrors.username = 'Username must be at least 3 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!passwordChecks(password).length || !passwordChecks(password).upper || !passwordChecks(password).number || !passwordChecks(password).symbol) {
      nextErrors.password = 'Password does not meet all requirements yet.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    await wait(450)
    const result = register(cleanUsername, cleanEmail, password)
    if (!result.ok) {
      setSubmitting(false)
      setErrors({ general: result.error ?? 'Sign-up failed. Try again.' })
      return
    }
    showToast('Account created. Welcome to Kalamora.')
    const nextUser = useAppStore.getState().user
    navigate(nextUser?.role === 'admin' ? '/admin/templates' : '/templates', {
      replace: true,
    })
  }

  const allChecksPassed = Object.values(checks).every(Boolean)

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
            to="/login"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium underline decoration-2 underline-offset-4"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="relative isolate flex flex-1 flex-col">
        <GridLines className="text-border-subtle" />
        <div className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
          <Reveal className="border-b-2 border-ink pb-6">
            <SplitReveal
              as="h1"
              text="Sign up for Kalamora."
              className="display-section max-w-3xl text-ink"
              trigger="mount"
            />
            <p className="mt-4 max-w-xl text-base leading-7 text-ink-muted">
              One account keeps your session results in a private gallery for 30 days.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:gap-10">
            <section
              aria-labelledby="register-form-title"
              className="min-w-0 lg:col-span-7"
            >
              <Reveal delay={0.06}>
              <div className="border-2 border-ink bg-surface">
                <div className="flex items-center justify-between gap-3 border-b-2 border-ink px-4 py-2.5 sm:px-6">
                  <h2 id="register-form-title" className="mono-label text-ink">
                    Create account
                  </h2>
                </div>

                <div className="p-4 sm:p-6 lg:p-8">
                  <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                    {errors.general && (
                      <p
                        role="alert"
                        className="border-2 border-danger bg-surface px-3 py-2 text-sm font-medium text-danger"
                      >
                        {errors.general}
                      </p>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="register-username" className="label">
                        Username
                      </label>
                      <input
                        id="register-username"
                        name="username"
                        type="text"
                        autoComplete="username"
                        className="input"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        aria-invalid={Boolean(errors.username)}
                        aria-describedby={errors.username ? 'register-username-error' : undefined}
                      />
                      {errors.username && (
                        <p
                          id="register-username-error"
                          className="text-sm font-medium text-danger"
                        >
                          {errors.username}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="register-email" className="label">
                        Email
                      </label>
                      <input
                        id="register-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        className="input"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'register-email-error' : undefined}
                      />
                      {errors.email && (
                        <p
                          id="register-email-error"
                          className="text-sm font-medium text-danger"
                        >
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="register-password" className="label">
                        Password
                      </label>
                      <input
                        id="register-password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        className="input"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        aria-invalid={Boolean(errors.password)}
                        aria-describedby={
                          errors.password
                            ? 'register-password-error register-password-rules'
                            : 'register-password-rules'
                        }
                      />
                      {errors.password && (
                        <p
                          id="register-password-error"
                          className="text-sm font-medium text-danger"
                        >
                          {errors.password}
                        </p>
                      )}
                      <div className="border border-border-subtle bg-surface-raised p-3">
                        <p className="mono-label text-ink-muted">Password rules</p>
                        <ul
                          id="register-password-rules"
                          aria-live="polite"
                          className="mt-2"
                        >
                          {checkLabels.map((item, index) => {
                            const passed = checks[item.key]
                            return (
                              <li
                                key={item.key}
                                className={`flex items-center gap-2 border-t border-border-subtle py-1.5 text-sm first:border-t-0 first:pt-0 last:pb-0 ${
                                  passed ? 'text-ink' : 'text-ink-muted'
                                }`}
                              >
                                <span className="mono-data text-[11px] text-ink-muted">
                                  {String(index + 1).padStart(2, '0')}
                                </span>
                                {passed ? (
                                  <Icon
                                    name="check"
                                    className="size-4 shrink-0 text-accent-strong"
                                  />
                                ) : (
                                  <span
                                    className="h-4 w-4 shrink-0 border border-ink-muted"
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{item.label}</span>
                                <span className="sr-only">
                                  {passed ? ' met' : ' not met'}
                                </span>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      aria-busy={submitting}
                      className="btn btn-primary mt-2 w-full"
                      aria-disabled={submitting || !allChecksPassed}
                    >
                      {submitting ? 'Creating account…' : 'Create account'}
                    </button>
                  </form>

                  <p className="mt-5 border-t border-border-subtle pt-4 text-sm text-ink-muted">
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="inline-flex min-h-11 items-center font-medium text-ink underline decoration-2 underline-offset-4"
                    >
                      Sign in
                    </Link>
                  </p>
                </div>
              </div>
              </Reveal>
            </section>

            <aside className="min-w-0 lg:col-span-5">
              <Reveal
                delay={0.12}
                className="relative isolate overflow-hidden border-2 border-ink bg-surface-inverse p-5 text-ink-inverse sm:p-7"
              >
                <GridLines className="text-surface-inverse-raised" />
                <div className="relative">
                  <h2 className="text-3xl font-semibold leading-tight">
                    A private shelf for your sessions.
                  </h2>
                  <p className="mt-4 max-w-sm text-sm leading-6 text-ink-inverse-muted">
                    No feed, no likes. Just the photos you chose to keep, held for
                    thirty days.
                  </p>

                  <ol className="mt-6 border-t border-border-inverse">
                    {[
                      'Pick an active template.',
                      'Sit through the five-second countdown and two-second pause.',
                      'Arrange the slots and save the result to your gallery.',
                    ].map((step, index) => (
                      <li
                        key={step}
                        className="flex gap-3 border-b border-border-inverse py-3 text-sm"
                      >
                        <span className="mono-data text-xs font-semibold text-accent">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span className="text-ink-inverse">{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div
                    className="mt-6 grid grid-cols-4 gap-2"
                    aria-hidden="true"
                  >
                    {[1, 2, 3, 4].map((item) => (
                      <div
                        key={item}
                        className="flex aspect-[4/5] items-end border border-dashed border-border-inverse p-1.5"
                      >
                        <span className="mono-data text-[10px] text-ink-inverse-muted">
                          {String(item).padStart(2, '0')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            </aside>
          </div>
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
