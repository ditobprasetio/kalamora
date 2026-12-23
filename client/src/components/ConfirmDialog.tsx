import { useEffect, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Icon } from './Icon'
import { useReducedMotion } from '../lib/hooks'

interface ConfirmDialogProps {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel: string
  loadingLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  loadingLabel,
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!open) return
    const previous =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    cancelRef.current?.focus()
    return () => {
      if (previous && previous.isConnected) previous.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!busy) onCancel()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true')
      if (focusable.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      const inside = active instanceof HTMLElement && active !== dialog && dialog.contains(active)
      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault()
          last.focus()
        }
      } else if (!inside || active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onCancel, busy])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm-dialog-backdrop"
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-ink/70 p-4"
          role="presentation"
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.16, ease: 'easeOut' }}
          onClick={(event) => {
            if (!busy && event.target === event.currentTarget) onCancel()
          }}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-busy={busy}
            aria-labelledby="confirm-dialog-title"
            aria-describedby={children ? 'confirm-dialog-body' : undefined}
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="my-auto w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-brand border-2 border-ink bg-surface text-ink"
          >
            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <h2
                  id="confirm-dialog-title"
                  className="min-w-0 break-words text-lg font-semibold leading-snug"
                >
                  {title}
                </h2>
                <button
                  type="button"
                  onClick={onCancel}
                  disabled={busy}
                  className="-mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:text-ink disabled:opacity-50"
                  aria-label="Close dialog"
                >
                  <Icon name="close" className="size-5" />
                </button>
              </div>
              {children && (
                <div id="confirm-dialog-body" className="mt-3 text-sm leading-relaxed text-ink-muted">
                  {children}
                </div>
              )}
              <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end sm:gap-3">
                <button
                  ref={cancelRef}
                  type="button"
                  className="btn btn-secondary w-full sm:w-auto"
                  onClick={onCancel}
                  disabled={busy}
                >
                  {cancelLabel}
                </button>
                <button
                  type="button"
                  className="btn btn-danger w-full sm:w-auto"
                  onClick={onConfirm}
                  disabled={busy}
                  aria-busy={busy}
                >
                  {busy ? (loadingLabel ?? 'Working…') : confirmLabel}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
