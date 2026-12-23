import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { useReducedMotion } from '../lib/hooks'

interface NavTabProps {
  to: string
  layoutId: string
  children: ReactNode
}

export function NavTab({ to, layoutId, children }: NavTabProps) {
  const reduced = useReducedMotion()

  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `inline-flex min-h-11 shrink-0 items-center px-1 text-sm font-medium transition-colors ${
          isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
        }`
      }
    >
      {({ isActive }) => (
        <span className="relative inline-flex">
          {children}
          {isActive && (
            <motion.span
              aria-hidden="true"
              layoutId={layoutId}
              className="absolute inset-x-0 -bottom-2 h-0.5 bg-accent-strong"
              transition={
                reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
              }
            />
          )}
        </span>
      )}
    </NavLink>
  )
}
