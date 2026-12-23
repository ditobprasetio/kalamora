import { useId } from 'react'

export function GridLines({ className = '' }: { className?: string }) {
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

export function TechnicalOrbit({ className = '' }: { className?: string }) {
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
