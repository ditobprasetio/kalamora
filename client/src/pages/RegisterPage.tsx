import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { BrandLogo } from '../components/BrandLogo'
import { LoadingPage } from '../components/BrandLoader'
import { PasswordField } from '../components/PasswordField'
import { PasswordRules } from '../components/PasswordRules'
import { Reveal } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import { GridLines } from '../components/Technical'
import { postLoginPath } from '../lib/authRoutes'
import { passwordChecks, passwordMeetsPolicy } from '../lib/passwordPolicy'
import { useAppStore } from '../store/useAppStore'

export function RegisterPage() {
  const user = useAppStore((state) => state.user)
  const authStatus = useAppStore((state) => state.authStatus)
  const token = useAppStore((state) => state.token)
  const register = useAppStore((state) => state.register)
  const showToast = useAppStore((state) => state.showToast)
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errors, setErrors] = useState<{
    username?: string
    email?: string
    password?: string
    confirmPassword?: string
    general?: string
  }>({})
  const [submitting, setSubmitting] = useState(false)

  if (authStatus === 'loading' && token) {
    return <LoadingPage />
  }

  if (user) {
    return <Navigate to={postLoginPath(user.role)} replace />
  }

  const checks = passwordChecks(password)

  const clearErrors = (...keys: Array<keyof typeof errors>) => {
    setErrors((prev) => {
      const hasGeneral = Boolean(prev.general)
      const hasField = keys.some((key) => Boolean(prev[key]))
      if (!hasGeneral && !hasField) return prev
      const next: typeof prev = { ...prev, general: undefined }
      for (const key of keys) next[key] = undefined
      return next
    })
  }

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
    if (!passwordMeetsPolicy(password)) {
      nextErrors.password = 'Password does not meet all requirements yet.'
    }
    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    setErrors({})
    setSubmitting(true)
    const result = await register(cleanUsername, cleanEmail, password)
    setSubmitting(false)
    if (!result.ok) {
      setErrors({
        general: result.error ?? 'Sign-up failed. Try again.',
        ...result.fieldErrors,
      })
      return
    }
    showToast('Account created. Welcome to Kalamora.')
    const nextUser = useAppStore.getState().user
    if (!nextUser) return
    navigate(postLoginPath(nextUser.role), { replace: true })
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
                        onChange={(event) => {
                          setUsername(event.target.value)
                          clearErrors('username')
                        }}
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
                        onChange={(event) => {
                          setEmail(event.target.value)
                          clearErrors('email')
                        }}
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

                    <PasswordField
                      id="register-password"
                      name="password"
                      label="Password"
                      value={password}
                      onChange={(value) => {
                        setPassword(value)
                        clearErrors('password', 'confirmPassword')
                      }}
                      show={showPassword}
                      onToggleShow={() => setShowPassword((visible) => !visible)}
                      error={errors.password}
                      describedBy="register-password-rules"
                    />
                    <PasswordRules id="register-password-rules" checks={checks} />

                    <PasswordField
                      id="register-confirm-password"
                      name="confirmPassword"
                      label="Confirm password"
                      value={confirmPassword}
                      onChange={(value) => {
                        setConfirmPassword(value)
                        clearErrors('confirmPassword')
                      }}
                      show={showConfirmPassword}
                      onToggleShow={() =>
                        setShowConfirmPassword((visible) => !visible)
                      }
                      error={errors.confirmPassword}
                    />

                    <button
                      type="submit"
                      disabled={submitting}
                      aria-busy={submitting}
                      className="btn btn-primary mt-2 w-full"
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
            Account data is stored on the Kalamora server.
          </p>
          <p className="mono-label text-ink-muted">A pause, turned into a photo.</p>
        </div>
      </footer>
    </div>
  )
}
