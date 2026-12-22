import { useSyncExternalStore } from 'react'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'
const finePointerQuery = '(pointer: fine)'

function subscribeMedia(query: string, callback: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {}
  const media = window.matchMedia(query)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}

function matchesMedia(query: string): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia(query).matches
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (callback) => subscribeMedia(reducedMotionQuery, callback),
    () => matchesMedia(reducedMotionQuery),
    () => false,
  )
}

export function useFinePointer(): boolean {
  return useSyncExternalStore(
    (callback) => subscribeMedia(finePointerQuery, callback),
    () => matchesMedia(finePointerQuery),
    () => false,
  )
}
