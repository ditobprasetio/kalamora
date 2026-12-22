import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../store/useAppStore'
import { useReducedMotion } from '../lib/hooks'

export function Toast() {
  const toast = useAppStore((state) => state.toast)
  const dismissToast = useAppStore((state) => state.dismissToast)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(dismissToast, 3000)
    return () => window.clearTimeout(timeout)
  }, [toast, dismissToast])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pb-[max(0px,env(safe-area-inset-bottom))]"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast}
            initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}
            className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-pill border-2 border-ink-inverse border-l-4 border-l-accent bg-ink px-4 py-2 text-sm text-ink-inverse"
          >
            <p className="min-w-0 flex-1">{toast}</p>
            <button
              type="button"
              onClick={dismissToast}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-inverse-muted hover:text-ink-inverse"
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
