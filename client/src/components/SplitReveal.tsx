import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { useReducedMotion } from '../lib/hooks'

type SplitTag = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'div' | 'span'

interface SplitRevealProps {
  text: string
  as?: SplitTag
  className?: string
  delay?: number
  trigger?: 'mount' | 'view'
  id?: string
}

export function SplitReveal({
  text,
  as: Tag = 'h2',
  className,
  delay = 0,
  trigger = 'view',
  id,
}: SplitRevealProps) {
  const reduced = useReducedMotion()

  if (reduced) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    )
  }

  const words = text.split(' ')

  const container: Variants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.055, delayChildren: delay },
    },
  }

  const word: Variants = {
    hidden: { y: '120%', opacity: 0 },
    visible: {
      y: '0%',
      opacity: 1,
      transition: { type: 'spring', stiffness: 340, damping: 32, mass: 0.7 },
    },
  }

  return (
    <Tag id={id} aria-label={text} className={className}>
      <motion.span
        aria-hidden="true"
        className="block"
        variants={container}
        initial="hidden"
        animate={trigger === 'mount' ? 'visible' : undefined}
        whileInView={trigger === 'view' ? 'visible' : undefined}
        viewport={trigger === 'view' ? { once: true, amount: 0.3 } : undefined}
      >
        {words.map((part, index) => (
          <SplitWord key={`${part}-${index}`} word={part} variants={word}>
            {index < words.length - 1 ? ' ' : null}
          </SplitWord>
        ))}
      </motion.span>
    </Tag>
  )
}

function SplitWord({
  word,
  variants,
  children,
}: {
  word: string
  variants: Variants
  children: ReactNode
}) {
  return (
    <>
      <span className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-bottom">
        <motion.span variants={variants} className="inline-block will-change-transform">
          {word}
        </motion.span>
      </span>
      {children}
    </>
  )
}
