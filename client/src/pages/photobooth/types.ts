import type { MotionProps } from 'motion/react'
import type { SlotTransform } from '../../data/types'
import { ease } from '../../lib/motion'

export type Stage = 'summary' | 'shoot' | 'select' | 'place' | 'eject' | 'preview' | 'error'

export interface SlotPlacement extends SlotTransform {
  shotId: string
}

export function stageMotion(reduced: boolean): MotionProps {
  if (reduced) return {}
  return {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.22, ease },
  }
}

export type ShootSub = 'count' | 'flash' | 'gap'
