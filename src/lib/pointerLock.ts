import { useSyncExternalStore } from 'react'
import { isTouch } from './useTouch'

/**
 * First-person mouse look: the scene captures the mouse (pointer lock), so moving it turns
 * the camera with no edge to stop at, and a crosshair in the middle of the view does the aiming.
 * Esc gives the mouse back (the browser does that itself).
 */

/** Set while we give the mouse back ourselves (a memory opening, leaving the hall), so it isn't mistaken for Esc. */
let releasing = false

const canvas = () => document.querySelector<HTMLCanvasElement>('canvas.scene, .scene canvas, canvas')

export const isLocked = () => typeof document !== 'undefined' && !!document.pointerLockElement

/** Capture the mouse for looking around. Only works from a click or key press; quietly does nothing otherwise. */
export function lockLook() {
  const c = canvas()
  if (!c || document.pointerLockElement === c || typeof c.requestPointerLock !== 'function') return
  try {
    Promise.resolve(c.requestPointerLock() as unknown).catch(() => {})
  } catch {
    /* refused, e.g. right after Esc: the next click tries again */
  }
}

/** After a button that leads back into the room: carry on looking around with the mouse (not on touch screens). */
export function lookAgain() {
  if (!isTouch()) lockLook()
}

/** Give the mouse back, e.g. so a memory card's buttons can be clicked. */
export function unlockLook() {
  if (!document.pointerLockElement) return
  releasing = true
  document.exitPointerLock()
}

/** Whether the lock just ended because we asked (true) or because the visitor pressed Esc (false). */
export function releasedByUs() {
  const v = releasing
  releasing = false
  return v
}

const subscribe = (cb: () => void) => {
  document.addEventListener('pointerlockchange', cb)
  return () => document.removeEventListener('pointerlockchange', cb)
}

/** React to the mouse being captured or let go (for the crosshair and hints). */
export const usePointerLocked = () => useSyncExternalStore(subscribe, isLocked, () => false)
