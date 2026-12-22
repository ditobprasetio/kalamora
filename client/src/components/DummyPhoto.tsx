import type { DummyShot } from '../data/types'

interface DummyPhotoProps {
  shot: Pick<DummyShot, 'seed' | 'index'>
  className?: string
}

export function DummyPhoto({ shot, className = '' }: DummyPhotoProps) {
  const variant = Math.abs(shot.seed) % 4
  const label = String(shot.index).padStart(2, '0')

  return (
    <svg
      viewBox="0 0 120 150"
      preserveAspectRatio="xMidYMid slice"
      className={`block h-full w-full ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      {variant === 0 && (
        <>
          <rect width="120" height="150" fill="var(--color-ink)" />
          <circle cx="60" cy="52" r="22" fill="var(--color-surface)" />
          <rect x="30" y="78" width="60" height="72" fill="var(--color-surface)" />
          <rect x="88" y="10" width="6" height="18" fill="var(--color-accent)" />
          <text
            x="10"
            y="140"
            className="font-mono"
            fontSize="13"
            fontWeight="600"
            fill="var(--color-ink-inverse)"
          >
            {label}
          </text>
        </>
      )}
      {variant === 1 && (
        <>
          <rect width="120" height="150" fill="var(--color-surface-raised)" />
          <circle cx="42" cy="50" r="18" fill="var(--color-ink)" />
          <circle cx="82" cy="66" r="14" fill="var(--color-ink)" />
          <rect x="20" y="78" width="44" height="72" fill="var(--color-ink)" />
          <rect x="70" y="88" width="34" height="62" fill="var(--color-ink)" />
          <rect x="10" y="10" width="5" height="20" fill="var(--color-accent)" />
          <text
            x="10"
            y="140"
            className="font-mono"
            fontSize="13"
            fontWeight="600"
            fill="var(--color-ink)"
          >
            {label}
          </text>
        </>
      )}
      {variant === 2 && (
        <>
          <rect width="120" height="150" fill="var(--color-surface)" />
          <rect
            x="16"
            y="16"
            width="88"
            height="96"
            fill="none"
            stroke="var(--color-ink)"
            strokeWidth="4"
          />
          <circle cx="60" cy="58" r="20" fill="var(--color-ink)" />
          <rect x="34" y="144" width="52" height="8" fill="var(--color-accent)" />
          <text
            x="10"
            y="140"
            className="font-mono"
            fontSize="13"
            fontWeight="600"
            fill="var(--color-ink)"
          >
            {label}
          </text>
        </>
      )}
      {variant === 3 && (
        <>
          <rect width="120" height="150" fill="var(--color-ink)" />
          <rect
            x="18"
            y="20"
            width="84"
            height="70"
            fill="var(--color-ink-inverse-muted)"
          />
          <circle cx="38" cy="88" r="12" fill="var(--color-ink-inverse)" />
          <circle cx="78" cy="94" r="16" fill="var(--color-ink-inverse)" />
          <rect x="54" y="44" width="6" height="22" fill="var(--color-accent)" />
          <text
            x="10"
            y="140"
            className="font-mono"
            fontSize="13"
            fontWeight="600"
            fill="var(--color-ink-inverse)"
          >
            {label}
          </text>
        </>
      )}
    </svg>
  )
}
