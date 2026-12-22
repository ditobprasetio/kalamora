import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Link, useLocation } from 'react-router'
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react'
import { BrandLogo } from '../components/BrandLogo'
import { Icon } from '../components/Icon'
import { Reveal, Stagger, StaggerItem, StaggerLi } from '../components/Motion'
import { SplitReveal } from '../components/SplitReveal'
import type { SessionUser } from '../data/types'
import { useFinePointer, useReducedMotion } from '../lib/hooks'
import { ease } from '../lib/motion'
import { useAppStore } from '../store/useAppStore'

function appPathFor(user: SessionUser) {
  return user.role === 'admin' ? '/admin/templates' : '/templates'
}

function GridLines({ className = '' }: { className?: string }) {
  const patternId = useId().replace(/:/g, '')
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    >
      <defs>
        <pattern id={patternId} width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M 48 0 L 0 0 0 48" fill="none" stroke="currentColor" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  )
}

function TechnicalOrbit({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 400 400"
      className={`pointer-events-none ${className}`}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1">
        <circle cx="200" cy="200" r="168" />
        <circle cx="200" cy="200" r="132" strokeDasharray="3 9" />
        <path d="M200 8v384M8 200h384" />
        <path d="M42 42l316 316M358 42L42 358" strokeDasharray="2 10" />
        <path d="M200 22v18M200 360v18M22 200h18M360 200h18" strokeWidth="2" />
      </g>
      <circle cx="200" cy="200" r="5" className="fill-accent" />
    </svg>
  )
}

function Callout({ label, reverse = false }: { label: string; reverse?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${reverse ? 'flex-row-reverse' : ''}`}>
      <span className="callout-dot" aria-hidden="true" />
      <span className="h-px w-7 bg-ink" aria-hidden="true" />
      <span className="whitespace-nowrap text-sm font-medium text-ink">{label}</span>
    </div>
  )
}

const landingAnchors = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#why-kalamora', label: 'Why Kalamora' },
  { href: '#the-pause', label: 'The pause' },
]

function LandingHeader({ user }: { user: SessionUser | null }) {
  const location = useLocation()
  const reduced = useReducedMotion()
  const locationKey = `${location.pathname}${location.search}${location.hash}`
  const [openOnPath, setOpenOnPath] = useState<string | null>(null)
  const menuOpen = openOnPath !== null && openOnPath === locationKey
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const closeMenu = () => setOpenOnPath(null)

  useEffect(() => {
    if (!menuOpen) return
    const menuButton = menuButtonRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => closeButtonRef.current?.focus())

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenOnPath(null)
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      menuButton?.focus()
    }
  }, [menuOpen])

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return
    const panel = panelRef.current
    if (!panel) return
    const items = Array.from(
      panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
    )
    if (items.length === 0) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const drawerTransition = reduced ? { duration: 0 } : { duration: 0.26, ease }

  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-surface">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-2.5 lg:py-4">
          <Link
            to="/"
            aria-label="Kalamora home"
            className="inline-flex min-h-11 shrink-0 items-center"
          >
            <BrandLogo variant="lockup" className="h-6 sm:h-7" />
          </Link>

          <nav
            aria-label="Landing page sections"
            className="hidden items-center gap-3 md:flex lg:gap-5"
          >
            {landingAnchors.map((anchor) => (
              <a
                key={anchor.href}
                href={anchor.href}
                className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-ink hover:text-accent-strong"
              >
                {anchor.label}
              </a>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 md:flex">
            {user ? (
              <Link
                to={appPathFor(user)}
                className="btn btn-primary whitespace-nowrap px-3 lg:px-5"
              >
                Open app
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn btn-secondary whitespace-nowrap px-3 lg:px-4"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="btn btn-primary whitespace-nowrap px-3 lg:px-4"
                >
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            onClick={() => setOpenOnPath(menuOpen ? null : locationKey)}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-ink bg-surface text-ink hover:bg-surface-raised md:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-6"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="landing-menu-backdrop"
              aria-hidden="true"
              className="fixed inset-0 z-40 bg-ink/60 md:hidden"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.18 }}
              onClick={closeMenu}
            />
            <motion.div
              key="landing-menu-drawer"
              id="landing-mobile-menu"
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              onKeyDown={handlePanelKeyDown}
              className="fixed inset-y-0 right-0 z-50 flex h-dvh w-[min(20rem,calc(100vw-2rem))] flex-col border-l-2 border-ink bg-surface md:hidden"
              initial={reduced ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={reduced ? { x: 0 } : { x: '100%' }}
              transition={drawerTransition}
            >
              <div className="flex items-center justify-between border-b-2 border-ink px-4 py-2.5">
                <Link
                  to="/"
                  aria-label="Kalamora home"
                  onClick={closeMenu}
                  className="inline-flex min-h-11 items-center"
                >
                  <BrandLogo variant="lockup" className="h-6" />
                </Link>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Close menu"
                  onClick={closeMenu}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-pill border-2 border-ink bg-surface text-ink hover:bg-surface-raised"
                >
                  <Icon name="close" className="size-5" />
                </button>
              </div>

              <div
                className="flex flex-1 flex-col gap-5 overflow-y-auto p-4"
                data-lenis-prevent
              >
                <nav aria-label="Landing page sections" className="flex flex-col">
                  {landingAnchors.map((anchor) => (
                    <a
                      key={anchor.href}
                      href={anchor.href}
                      onClick={closeMenu}
                      className="inline-flex min-h-12 items-center border-b border-border-subtle text-base font-medium text-ink hover:text-accent-strong"
                    >
                      {anchor.label}
                    </a>
                  ))}
                </nav>

                <div className="mt-auto flex flex-col gap-2 border-t border-border-subtle pt-4">
                  {user ? (
                    <Link
                      to={appPathFor(user)}
                      onClick={closeMenu}
                      className="btn btn-primary w-full"
                    >
                      Open app
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={closeMenu}
                        className="btn btn-secondary w-full"
                      >
                        Log in
                      </Link>
                      <Link
                        to="/register"
                        onClick={closeMenu}
                        className="btn btn-primary w-full"
                      >
                        Create account
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}

const heroContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09, delayChildren: 0.03 } },
}

const heroItem: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 220, damping: 24, mass: 0.9 },
  },
}

const heroCamera: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 170, damping: 22, mass: 0.95 },
  },
}

const heroCallout: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring',
      stiffness: 260,
      damping: 24,
      mass: 0.8,
      delay: 0.3,
    },
  },
}

function clampPointer(value: number) {
  return Math.max(-1, Math.min(1, value))
}

function Hero({ user }: { user: SessionUser | null }) {
  const heroTo = user ? appPathFor(user) : '/register'
  const reduced = useReducedMotion()
  const finePointer = useFinePointer()
  const magneticActive = finePointer && !reduced
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const springX = useSpring(pointerX, { stiffness: 140, damping: 18, mass: 0.45 })
  const springY = useSpring(pointerY, { stiffness: 140, damping: 18, mass: 0.45 })
  const rotateY = useTransform(springX, [-1, 1], [-7, 7])
  const rotateX = useTransform(springY, [-1, 1], [6, -6])
  const rotateZ = useTransform(springX, [-1, 1], [-1.5, 1.5])
  const shiftX = useTransform(springX, [-1, 1], [-8, 8])
  const shiftY = useTransform(springY, [-1, 1], [-8, 8])

  useEffect(() => {
    if (!magneticActive) return
    const section = sectionRef.current
    const stage = stageRef.current
    if (!section || !stage) return

    const point = { x: 0, y: 0 }
    let hasPoint = false
    let frame: number | null = null

    const apply = () => {
      frame = null
      if (!hasPoint) return
      const rect = stage.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = clampPointer((point.x - (rect.left + rect.width / 2)) / (rect.width / 2))
      const ny = clampPointer((point.y - (rect.top + rect.height / 2)) / (rect.height / 2))
      pointerX.set(nx)
      pointerY.set(ny)
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      point.x = event.clientX
      point.y = event.clientY
      hasPoint = true
      if (frame === null) frame = window.requestAnimationFrame(apply)
    }

    const reset = () => {
      hasPoint = false
      if (frame !== null) {
        window.cancelAnimationFrame(frame)
        frame = null
      }
      pointerX.set(0)
      pointerY.set(0)
    }

    section.addEventListener('pointermove', handlePointerMove, { passive: true })
    section.addEventListener('pointerleave', reset)
    section.addEventListener('pointercancel', reset)
    window.addEventListener('blur', reset)

    return () => {
      reset()
      section.removeEventListener('pointermove', handlePointerMove)
      section.removeEventListener('pointerleave', reset)
      section.removeEventListener('pointercancel', reset)
      window.removeEventListener('blur', reset)
    }
  }, [magneticActive, pointerX, pointerY])

  const facts = [
    'Layouts for 1–6 frames',
    'Download your finished strip',
    'Private gallery for 30 days',
  ]

  return (
    <section
      ref={sectionRef}
      className="relative isolate overflow-hidden border-b-2 border-ink bg-surface"
    >
      <motion.div
        className="relative mx-auto flex max-w-7xl flex-col items-center px-4 pb-10 pt-12 text-center sm:px-6 sm:pb-14 sm:pt-16 lg:px-8 lg:pb-16 lg:pt-20"
        variants={reduced ? undefined : heroContainer}
        initial={reduced ? false : 'hidden'}
        animate={reduced ? undefined : 'visible'}
      >
        <div className="flex max-w-4xl flex-col items-center">
          <SplitReveal
            as="h1"
            text="A pause, turned into a photo."
            className="display-hero text-ink"
            trigger="mount"
            delay={0.03}
          />
          <motion.p
            className="mt-6 max-w-2xl text-base leading-7 text-ink-muted sm:text-lg sm:leading-8"
            variants={reduced ? undefined : heroItem}
          >
            Gather the people closest to you and turn a few quiet seconds into a strip
            you can keep. Pick from layouts of one to six frames, then download your
            finished photo from a private gallery that lasts 30 days.
          </motion.p>
          <motion.div
            className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center"
            variants={reduced ? undefined : heroItem}
          >
            <Link to={heroTo} className="btn btn-primary w-full px-6 sm:w-auto">
              Start a session
            </Link>
            <a
              href="#how-it-works"
              className="btn btn-secondary w-full px-5 sm:w-auto"
            >
              See how it works
            </a>
          </motion.div>
          <motion.ul
            className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-ink-muted"
            variants={reduced ? undefined : heroItem}
          >
            {facts.map((fact) => (
              <li key={fact} className="flex items-center gap-2">
                <span
                  className="size-1.5 shrink-0 rounded-full bg-accent-strong"
                  aria-hidden="true"
                />
                {fact}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div
          className="relative mt-10 w-full max-w-5xl sm:mt-12"
          variants={reduced ? undefined : heroContainer}
        >
          <motion.div
            ref={stageRef}
            className="relative mx-auto flex aspect-square w-full max-w-[21rem] items-center justify-center sm:max-w-[29rem] lg:max-w-[34rem]"
            variants={reduced ? undefined : heroCamera}
            style={{ perspective: 1000 }}
          >
            <motion.div
              className={`relative flex h-full w-full items-center justify-center${
                magneticActive ? ' will-change-transform' : ''
              }`}
              style={
                magneticActive
                  ? { rotateX, rotateY, rotateZ, x: shiftX, y: shiftY }
                  : undefined
              }
            >
              <TechnicalOrbit className="absolute inset-0 h-full w-full text-border" />
              <picture>
                <source
                  srcSet="/brand/landing/camera-hero-800.webp 800w, /brand/landing/camera-hero.webp 1600w"
                  sizes="(min-width: 1024px) 34rem, (min-width: 640px) 29rem, 21rem"
                  type="image/webp"
                />
                <img
                  src="/brand/landing/camera-hero.png"
                  alt="Kalamora photobooth camera, a compact instant camera with a single lens and a strip slot"
                  className="relative z-10 w-[88%] max-w-none object-contain"
                  width={1600}
                  height={1600}
                  fetchPriority="high"
                />
              </picture>
            </motion.div>
          </motion.div>
          <motion.div
            className="absolute left-0 top-[16%] hidden lg:block"
            variants={reduced ? undefined : heroCallout}
          >
            <Callout label="Layouts for 1–6 frames" />
          </motion.div>
          <motion.div
            className="absolute right-0 top-[44%] hidden lg:block"
            variants={reduced ? undefined : heroCallout}
          >
            <Callout label="Private gallery · 30 days" reverse />
          </motion.div>
          <motion.div
            className="absolute bottom-[12%] left-[2%] hidden lg:block"
            variants={reduced ? undefined : heroCallout}
          >
            <Callout label="Download your finished strip" />
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  )
}

function ThePause() {
  return (
    <section id="the-pause" className="scroll-mt-28 border-b-2 border-ink bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="min-w-0 lg:col-span-5">
            <SplitReveal
              as="h2"
              text="Kala is time. Mora is the pause."
              className="display-section text-ink"
            />
            <div className="mt-6 space-y-4 text-base leading-7 text-ink-muted">
              <p>
                Kalamora is built around the space between the countdown and the shutter.
                That pause is the point: a moment to stop arranging yourself and simply be
                there with the people around you.
              </p>
              <p>
                No filters, no retakes, no infinite roll. One small machine and a strip of
                frames you can keep.
              </p>
            </div>
          </Reveal>

          <Stagger className="grid min-w-0 gap-6 sm:grid-cols-3 lg:col-span-7 lg:gap-5 lg:pl-6">
            <StaggerItem className="border-t-2 border-ink pt-4">
              <h3 className="text-2xl font-semibold text-ink">Kala is time</h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                A short countdown gives everyone a beat to settle in before each frame.
              </p>
            </StaggerItem>
            <StaggerItem className="border-t-2 border-ink pt-4">
              <h3 className="text-2xl font-semibold text-ink">Mora is the pause</h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                A quiet breath between shots, so the next frame feels unhurried.
              </p>
            </StaggerItem>
            <StaggerItem className="border-t-2 border-ink pt-4">
              <h3 className="text-2xl font-semibold text-ink">Kalamora is the space</h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                The pause inside time, turned into a small strip of photographs to keep.
              </p>
            </StaggerItem>
          </Stagger>
        </div>
      </div>
    </section>
  )
}

const steps = [
  {
    title: 'Pick a layout',
    copy: 'Choose from layouts of one to six frames, in a range of styles to suit the moment.',
  },
  {
    title: 'Settle in',
    copy: 'A short countdown gives you time to get ready, with a quiet breath between shots. No retakes.',
  },
  {
    title: 'Choose your frames',
    copy: 'Pick the shots you like and place them into the layout. Every frame should hold a photo before you save.',
  },
  {
    title: 'Keep it in your gallery',
    copy: 'Your finished strip lands in your private gallery for 30 days, ready to download whenever you want.',
  },
]

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-28 border-b-2 border-ink bg-surface"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-6 border-b border-ink pb-8 lg:grid-cols-12 lg:items-end">
          <Reveal className="min-w-0 lg:col-span-7">
            <SplitReveal
              as="h2"
              text="Four beats, one photo."
              className="display-section text-ink"
            />
          </Reveal>
          <Reveal
            className="max-w-md text-base leading-7 text-ink-muted lg:col-span-5 lg:justify-self-end"
            delay={0.08}
          >
            A session is short on purpose. Every step points toward the same thing: a
            strip that feels like the moment, not a production.
          </Reveal>
        </div>

        <Stagger className="mt-10">
          <ol className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <StaggerLi key={step.title} className="min-w-0 border-t-2 border-ink pt-4">
                <h3 className="text-lg font-semibold leading-tight text-ink">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{step.copy}</p>
              </StaggerLi>
            ))}
          </ol>
        </Stagger>
      </div>
    </section>
  )
}

const specs = [
  {
    term: 'Layouts',
    detail:
      'One to six frames per strip, with a range of layouts and styles to match the moment.',
  },
  {
    term: 'Shots',
    detail: 'Two shots per frame, capped at ten shots in a single session.',
  },
  {
    term: 'Privacy',
    detail: 'Your strips stay private to your account, saved for 30 days.',
  },
  {
    term: 'Download',
    detail:
      'Download any finished strip whenever you want, before its 30 days are up.',
  },
]

function WhyKalamora() {
  return (
    <section
      id="why-kalamora"
      className="relative isolate scroll-mt-28 overflow-hidden border-b-2 border-ink bg-surface-inverse text-ink-inverse"
    >
      <GridLines className="text-surface-inverse-raised" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <Reveal className="min-w-0 lg:col-span-5">
            <SplitReveal
              as="h2"
              text="Made for the people you keep close."
              className="display-section text-ink-inverse"
            />
            <p className="mt-5 max-w-md text-base leading-7 text-ink-inverse-muted">
              Kalamora is not a camera roll or a studio. It gives you and your favourite
              people a simple ritual: choose a layout, take a breath, and keep a strip you
              can download and revisit.
            </p>
          </Reveal>

          <Stagger className="min-w-0 lg:col-span-7">
            <dl className="grid gap-0 sm:grid-cols-2 sm:gap-x-8">
              {specs.map((spec) => (
                <StaggerItem
                  key={spec.term}
                  className="flex flex-col gap-1 border-t border-border-inverse py-4"
                >
                  <dt className="text-sm font-semibold text-ink-inverse">{spec.term}</dt>
                  <dd className="text-sm leading-6 text-ink-inverse-muted">
                    {spec.detail}
                  </dd>
                </StaggerItem>
              ))}
            </dl>
          </Stagger>
        </div>
      </div>
    </section>
  )
}

function PhotostripPreview() {
  return (
    <section className="border-b-2 border-ink bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          <Reveal className="min-w-0 lg:col-span-5">
            <SplitReveal
              as="h2"
              text="Plenty of ways to frame the moment."
              className="display-section text-ink"
            />
            <p className="mt-5 max-w-md text-base leading-7 text-ink-muted">
              From one big portrait to a six-frame strip, pick a layout and style that
              fits the mood. Choose your favourite shots, fill the slots, and save a
              single strip ready to download.
            </p>
            <Stagger className="mt-8">
              <ul>
                <StaggerLi className="border-t border-border-subtle py-3 text-sm leading-6 text-ink-muted">
                  Layouts range from one to six frames, with a mix of styles.
                </StaggerLi>
                <StaggerLi className="border-t border-border-subtle py-3 text-sm leading-6 text-ink-muted">
                  Every frame in the strip needs a photo before you save.
                </StaggerLi>
                <StaggerLi className="border-y border-border-subtle py-3 text-sm leading-6 text-ink-muted">
                  Saved strips stay in your private gallery for 30 days, ready to download.
                </StaggerLi>
              </ul>
            </Stagger>
          </Reveal>

          <Reveal className="min-w-0 lg:col-span-7" delay={0.08}>
            <div className="mx-auto w-full max-w-[19rem] border-2 border-ink bg-surface-raised p-3 sm:p-4">
              <div className="mt-0 grid gap-3">
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-ink bg-surface-inverse text-ink-inverse">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 240 180"
                    className="h-full w-full"
                  >
                    <g fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="120" cy="90" r="54" />
                      <circle cx="120" cy="90" r="34" strokeDasharray="3 7" />
                      <path d="M0 90h240M120 0v180" />
                    </g>
                    <circle cx="120" cy="90" r="5" className="fill-accent" />
                  </svg>
                </div>

                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-ink bg-surface text-ink">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 240 180"
                    className="h-full w-full"
                  >
                    <g fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M36 144V36h168v108z" />
                      <path d="M36 54h168M36 126h168" strokeDasharray="3 7" />
                    </g>
                    <rect x="96" y="66" width="48" height="48" className="fill-accent" />
                  </svg>
                </div>

                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border border-ink bg-accent-strong text-ink-inverse">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 240 180"
                    className="h-full w-full"
                  >
                    <g fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M24 36l192 108M216 36L24 144" />
                      <circle cx="120" cy="90" r="42" />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-ink-muted">
              Illustrative strip · your frames depend on the template
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function ClosingCta({ user }: { user: SessionUser | null }) {
  return (
    <section className="relative isolate overflow-hidden border-b-2 border-ink bg-surface">
      <GridLines className="text-border-subtle" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <Reveal className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="min-w-0 lg:col-span-8">
            <SplitReveal
              as="h2"
              text="Take a pause."
              className="display-cta text-ink"
            />
          </div>
          <div className="min-w-0 lg:col-span-4 lg:pb-1">
            <p className="text-base leading-7 text-ink-muted">
              Gather your people. Pick a layout. Take home a strip you can keep.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col">
              {user ? (
                <Link
                  to={appPathFor(user)}
                  className="btn btn-primary w-full px-6 sm:w-auto"
                >
                  Open app
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="btn btn-primary w-full px-6 sm:w-auto"
                  >
                    Create account
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn-secondary w-full px-5 sm:w-auto"
                  >
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function LandingFooter({ user }: { user: SessionUser | null }) {
  const year = new Date().getFullYear()

  return (
    <footer className="bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-10 border-b border-border-subtle pb-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <Link
              to="/"
              aria-label="Kalamora home"
              className="inline-flex min-h-11 items-center"
            >
              <BrandLogo variant="lockup" className="h-6 w-auto" />
            </Link>
            <p className="mt-2 max-w-xs text-sm leading-6 text-ink-muted">
              A pause, turned into a photo.
            </p>
            <p className="mt-4 text-sm font-medium text-accent-strong">
              Private gallery · 30 days
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-ink">Explore</h2>
            <ul className="mt-2 flex flex-col">
              <li>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                >
                  How it works
                </a>
              </li>
              <li>
                <a
                  href="#why-kalamora"
                  className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                >
                  Why Kalamora
                </a>
              </li>
              <li>
                <a
                  href="#the-pause"
                  className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                >
                  The pause
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-ink">Account</h2>
            <ul className="mt-2 flex flex-col">
              {user ? (
                <li>
                  <Link
                    to={appPathFor(user)}
                    className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                  >
                    Open app
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link
                      to="/login"
                      className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                    >
                      Log in
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/register"
                      className="inline-flex min-h-11 items-center text-sm text-ink hover:text-accent-strong"
                    >
                      Create account
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-ink">Keep</h2>
            <p className="mt-3 text-sm leading-6 text-ink-muted">
              Photos stay in your private gallery for 30 days. Download what you want to
              keep before the 30 days are up.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Kalamora</p>
          <p>Private gallery · 30 days</p>
        </div>
      </div>
    </footer>
  )
}

export function LandingPage() {
  const user = useAppStore((state) => state.user)

  return (
    <div className="min-h-dvh bg-surface text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <LandingHeader user={user} />
      <main id="main">
        <Hero user={user} />
        <ThePause />
        <HowItWorks />
        <WhyKalamora />
        <PhotostripPreview />
        <ClosingCta user={user} />
      </main>
      <LandingFooter user={user} />
    </div>
  )
}
