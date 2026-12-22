import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { useReducedMotion } from '../lib/hooks'
import { ease, itemVariants, listVariants } from '../lib/motion'

interface RevealProps {
  children: ReactNode
  className?: string
  delay?: number
  y?: number
}

export function Reveal({ children, className, delay = 0, y = 18 }: RevealProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.55, delay, ease }}
    >
      {children}
    </motion.div>
  )
}

interface StaggerProps {
  children: ReactNode
  className?: string
}

export function Stagger({ children, className }: StaggerProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      variants={listVariants(false)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.12 }}
    >
      {children}
    </motion.div>
  )
}

interface StaggerItemProps {
  children: ReactNode
  className?: string
}

export function StaggerItem({ children, className }: StaggerItemProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div className={className} variants={itemVariants(false)}>
      {children}
    </motion.div>
  )
}

export function StaggerLi({ children, className }: StaggerItemProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <li className={className}>{children}</li>
  }

  return (
    <motion.li className={className} variants={itemVariants(false)}>
      {children}
    </motion.li>
  )
}

interface StaggerTbodyProps {
  children: ReactNode
  className?: string
}

export function StaggerTbody({ children, className }: StaggerTbodyProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <tbody className={className}>{children}</tbody>
  }

  return (
    <motion.tbody
      className={className}
      variants={listVariants(false)}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.08 }}
    >
      {children}
    </motion.tbody>
  )
}

export function StaggerTr({ children, className }: StaggerItemProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return <tr className={className}>{children}</tr>
  }

  return (
    <motion.tr className={className} variants={itemVariants(false)}>
      {children}
    </motion.tr>
  )
}
