import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { motion } from 'motion/react'
import { useLocation, useNavigate } from 'react-router'
import { useReducedMotion } from '../lib/hooks'
import { ease } from '../lib/motion'

const COVER_SECONDS = 0.38
const REVEAL_SECONDS = 0.42
const HOLD_MAX_MS = 140

type Phase = 'idle' | 'cover' | 'hold' | 'reveal'

interface CurtainContextValue {
  markReady: () => void
}

const CurtainContext = createContext<CurtainContextValue>({
  markReady: () => {},
})

export function PageReady() {
  const { markReady } = useContext(CurtainContext)
  useEffect(() => {
    markReady()
  }, [markReady])
  return null
}

export function CurtainTransition({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const reducedMotion = useReducedMotion()

  const [phase, setPhase] = useState<Phase>('idle')
  const [origin, setOrigin] = useState({ x: 0, y: 0 })

  const phaseRef = useRef<Phase>('idle')
  const activeRef = useRef(false)
  const targetRef = useRef('/')
  const holdTimerRef = useRef<number | null>(null)

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }, [])

  const markReady = useCallback(() => {
    if (!activeRef.current || phaseRef.current !== 'hold') return
    clearHoldTimer()
    phaseRef.current = 'reveal'
    setPhase('reveal')
  }, [clearHoldTimer])

  const contextValue = useMemo(() => ({ markReady }), [markReady])

  useEffect(() => {
    if (reducedMotion) return

    const handleClick = (event: MouseEvent) => {
      if (
        activeRef.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target
      if (!(target instanceof Element)) return

      const anchor = target.closest<HTMLAnchorElement>('a[href]')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || !href.startsWith('/') || href.startsWith('//')) return
      if (anchor.hasAttribute('download')) return

      const anchorTarget = anchor.getAttribute('target')
      if (anchorTarget && anchorTarget !== '_self') return
      if (
        anchor.dataset.curtain === 'skip' ||
        anchor.getAttribute('aria-disabled') === 'true'
      ) {
        return
      }

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (location.pathname !== '/') return
      if (url.pathname !== '/login' && url.pathname !== '/register') return

      const to = `${url.pathname}${url.search}${url.hash}`
      const current = `${location.pathname}${location.search}${location.hash}`
      if (to === current) return

      event.preventDefault()

      const rect = anchor.getBoundingClientRect()
      const keyboardClick =
        event.detail === 0 || (event.clientX === 0 && event.clientY === 0)
      const x = keyboardClick ? rect.left + rect.width / 2 : event.clientX
      const y = keyboardClick ? rect.top + rect.height / 2 : event.clientY

      activeRef.current = true
      targetRef.current = to
      setOrigin({ x, y })
      phaseRef.current = 'cover'
      setPhase('cover')
    }

    document.addEventListener('click', handleClick, true)
    return () => document.removeEventListener('click', handleClick, true)
  }, [
    location.pathname,
    location.search,
    location.hash,
    reducedMotion,
  ])

  useEffect(() => clearHoldTimer, [clearHoldTimer])

  const handleAnimationComplete = () => {
    if (phaseRef.current === 'cover') {
      const to = targetRef.current
      phaseRef.current = 'hold'
      setPhase('hold')
      clearHoldTimer()
      holdTimerRef.current = window.setTimeout(() => {
        if (phaseRef.current === 'hold') {
          phaseRef.current = 'reveal'
          setPhase('reveal')
        }
      }, HOLD_MAX_MS)
      navigate(to)
      return
    }

    if (phaseRef.current === 'reveal') {
      clearHoldTimer()
      activeRef.current = false
      phaseRef.current = 'idle'
      setPhase('idle')
    }
  }

  const at = `${origin.x}px ${origin.y}px`
  const openClip = `circle(0% at ${at})`
  const coveredClip = `circle(150% at ${at})`

  return (
    <CurtainContext.Provider value={contextValue}>
      {children}
      {phase !== 'idle' && (
        <div className="fixed inset-0 z-[100]" aria-hidden="true">
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-surface-inverse"
            style={{ clipPath: openClip }}
            initial={{ clipPath: openClip }}
            animate={{ clipPath: phase === 'reveal' ? openClip : coveredClip }}
            transition={{
              duration: phase === 'reveal' ? REVEAL_SECONDS : COVER_SECONDS,
              ease,
            }}
            onAnimationComplete={handleAnimationComplete}
          >
            <span className="h-1.5 w-16 bg-accent" />
          </motion.div>
        </div>
      )}
    </CurtainContext.Provider>
  )
}
