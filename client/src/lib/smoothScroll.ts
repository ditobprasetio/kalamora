import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useReducedMotion } from './hooks'

let activeLenis: Lenis | null = null

export function scrollToTop() {
  if (activeLenis) {
    activeLenis.scrollTo(0, { immediate: true })
    return
  }
  window.scrollTo(0, 0)
}

export function useSmoothScroll() {
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (reducedMotion) return

    const lenis = new Lenis({
      autoRaf: true,
      duration: 0.85,
      smoothWheel: true,
      anchors: false,
      allowNestedScroll: true,
    })
    activeLenis = lenis

    const handleAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const target = event.target
      if (!(target instanceof Element)) return

      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!anchor) return

      const hash = anchor.getAttribute('href')
      if (!hash || hash === '#') return

      const destination = document.querySelector<HTMLElement>(hash)
      if (!destination) return

      event.preventDefault()
      const header = document.querySelector<HTMLElement>('header')
      const offset = header ? -(header.getBoundingClientRect().height + 16) : -16
      lenis.scrollTo(destination, { offset, duration: 0.9 })
      window.history.replaceState(null, '', hash)
    }

    document.addEventListener('click', handleAnchorClick)

    return () => {
      document.removeEventListener('click', handleAnchorClick)
      lenis.destroy()
      activeLenis = null
    }
  }, [reducedMotion])
}
