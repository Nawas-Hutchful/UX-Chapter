import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
const subscribe = (cb: () => void) => {
  const mql = window.matchMedia(query)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}

export const prefersReducedMotion = () => window.matchMedia(query).matches
export const useReducedMotion = () => useSyncExternalStore(subscribe, prefersReducedMotion, () => false)
