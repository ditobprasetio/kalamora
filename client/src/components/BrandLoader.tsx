import { motion } from 'motion/react'
import { BrandLogo } from './BrandLogo'
import { useReducedMotion } from '../lib/hooks'

interface BrandLoaderProps {
  label?: string
  detail?: string
  layout?: 'stacked' | 'inline'
  className?: string
}

export function BrandLoader({
  label = 'Loading Kalamora',
  detail,
  layout = 'stacked',
  className = '',
}: BrandLoaderProps) {
  const reducedMotion = useReducedMotion()
  const inline = layout === 'inline'

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' }}
      className={`flex items-center ${inline ? 'gap-3' : 'flex-col gap-4'} ${className}`}
    >
      <BrandLogo
        variant="symbol"
        className={inline ? 'h-7 w-auto' : 'h-12 w-auto sm:h-14'}
      />
      <div
        aria-hidden="true"
        className={`flex items-center justify-between overflow-hidden border-y border-border-subtle ${
          inline ? 'h-4 w-24 px-0.5' : 'h-6 w-44 px-1'
        }`}
      >
        {Array.from({ length: 7 }, (_, index) => (
          <span
            key={index}
            className={`loader-tick w-0.5 ${inline ? 'h-2' : 'h-3.5'} ${
              index === 3 ? 'bg-accent-strong' : 'bg-ink-muted'
            }`}
            style={{ animationDelay: `${index * 90}ms` }}
          />
        ))}
      </div>
      <p className={`font-medium text-ink ${inline ? 'text-sm' : 'text-base'}`}>
        {label}
      </p>
      {detail && !inline && (
        <p className="max-w-xs text-center text-sm text-ink-muted">{detail}</p>
      )}
    </motion.div>
  )
}

interface LoadingPageProps {
  label?: string
  detail?: string
}

export function LoadingPage({ label, detail }: LoadingPageProps) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-surface px-4 py-10 text-ink">
      <div
        aria-hidden="true"
        className="tick-pattern pointer-events-none absolute inset-x-0 top-0 h-10 border-b border-border-subtle"
      />
      <div
        aria-hidden="true"
        className="tick-pattern pointer-events-none absolute inset-x-0 bottom-0 h-10 border-t border-border-subtle"
      />
      <main className="relative flex flex-col items-center justify-center">
        <BrandLoader label={label} detail={detail} />
      </main>
    </div>
  )
}
