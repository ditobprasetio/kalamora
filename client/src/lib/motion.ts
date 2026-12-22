import type { Variants } from 'motion/react'

export const ease = [0.22, 1, 0.36, 1] as const

export function itemVariants(reduced: boolean): Variants {
  if (reduced) {
    return {
      hidden: { opacity: 1, y: 0 },
      visible: { opacity: 1, y: 0 },
    }
  }
  return {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease },
    },
  }
}

export function listVariants(reduced: boolean): Variants {
  if (reduced) {
    return {
      hidden: {},
      visible: {},
    }
  }
  return {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.08, delayChildren: 0.04 },
    },
  }
}
