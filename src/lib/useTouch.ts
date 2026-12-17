import { useSyncExternalStore } from 'react'

/** A touch screen as the main input (phones, tablets): show "swipe" and "tap" rather than "scroll" and "click". */
const query = '(hover: none) and (pointer: coarse)'
const subscribe = (cb: () => void) => {
  const mql = window.matchMedia(query)
  mql.addEventListener('change', cb)
  return () => mql.removeEventListener('change', cb)
}

export const isTouch = () => window.matchMedia(query).matches
export const useTouch = () => useSyncExternalStore(subscribe, isTouch, () => false)
