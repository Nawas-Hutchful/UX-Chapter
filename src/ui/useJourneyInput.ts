import { useEffect } from 'react'
import { WALK_LENGTH, WALK_STOPS } from '../scene/layout'
import { rig } from '../scene/rig'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import { useWrap } from '../state/store'

/** Walk progress (0–1) per pixel: about 6 mm of walking per wheel pixel, 12 mm per pixel of swipe. */
const WHEEL = 0.006 / WALK_LENGTH
const SWIPE = 0.012 / WALK_LENGTH
const KEY_STEP = 1.6 / WALK_LENGTH
/** How far (in progress) you must keep scrolling back at the entrance before the door closes behind you. */
const EXIT_PULL = 1.1 / WALK_LENGTH
/** Reduced motion walks from stop to stop along the path instead of gliding. */
const STOPS = WALK_STOPS

/**
 * The one scroll source: wheel, touch and keys. What they do depends on the phase:
 * at the closed door they open it, in the hall they walk (and walking back out past the
 * entrance closes the door), and while facing a screen or reading a card scroll is locked.
 * The pointer (or a sideways swipe) drives the look-around in the hall.
 */
export function useJourneyInput() {
  useEffect(() => {
    let lastStep = 0
    let touch: { x: number; y: number } | null = null
    /** Backward scroll piled up while already standing at the entrance. */
    let pull = 0

    /** Move the walk target by `delta` (positive = forward); handles leaving through the door. */
    const move = (delta: number) => {
      const atEntrance = rig.walkTarget <= 0.004
      if (delta < 0 && atEntrance) {
        pull += -delta
        if (pull > EXIT_PULL) { pull = 0; useWrap.getState().closeDoor() }
        return
      }
      pull = 0
      rig.walkTarget = Math.min(1, Math.max(0, rig.walkTarget + delta))
    }

    const step = (dir: 1 | -1) => {
      if (!prefersReducedMotion()) { move(dir * KEY_STEP); return }
      const here = rig.walkTarget
      if (dir < 0 && here <= 0.004) { useWrap.getState().closeDoor(); return }
      const next = dir > 0 ? STOPS.find((u) => u > here + 0.01) : [...STOPS].reverse().find((u) => u < here - 0.01)
      if (next !== undefined) rig.walkTarget = next
    }

    const walk = (delta: number) => {
      if (prefersReducedMotion()) {
        const now = performance.now()
        if (now - lastStep > 450 && Math.abs(delta) > 0.02) { lastStep = now; step(delta > 0 ? 1 : -1) }
      } else {
        move(delta)
      }
    }

    const onWheel = (e: WheelEvent) => {
      const { phase, openDoor } = useWrap.getState()
      if (phase === 'doorClosed' && e.deltaY > 8) openDoor()
      else if (phase === 'hallway') walk(e.deltaY * WHEEL * (e.deltaMode === 1 ? 33 : 1))
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      rig.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      rig.pointerY = (e.clientY / window.innerHeight) * 2 - 1
    }
    const recenter = () => { rig.pointerX = 0; rig.pointerY = 0 }
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0]
      touch = t ? { x: t.clientX, y: t.clientY } : null
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!touch) return
      const t = e.touches[0]
      const dy = touch.y - t.clientY
      const dx = t.clientX - touch.x
      touch = { x: t.clientX, y: t.clientY }
      const { phase, openDoor } = useWrap.getState()
      if (phase === 'doorClosed' && dy > 12) openDoor()
      else if (phase === 'hallway') {
        walk(dy * SWIPE)
        // A sideways swipe looks around; it eases back to center when the finger lifts.
        rig.pointerX = Math.max(-1, Math.min(1, rig.pointerX - (dx / window.innerWidth) * 2.5))
      }
    }
    const onKey = (e: KeyboardEvent) => {
      const s = useWrap.getState()
      if (e.key === 'Escape') {
        if (s.phase === 'card') s.closeCard()
        else if (s.phase === 'facing') s.leaveTarget()
        return
      }
      // Leave keys alone while a button or link has focus (Space/Enter belong to it).
      const onControl = (e.target as HTMLElement)?.closest?.('button, a, input, [role="dialog"]')
      const forward = ['ArrowDown', 'PageDown', 's', 'w'].includes(e.key) || (e.key === ' ' && !onControl)
      const back = ['ArrowUp', 'PageUp'].includes(e.key)
      if (s.phase === 'doorClosed' && forward) { e.preventDefault(); s.openDoor() }
      else if (s.phase === 'hallway' && (forward || back)) { e.preventDefault(); step(forward ? 1 : -1) }
    }

    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.documentElement.addEventListener('pointerleave', recenter)
    window.addEventListener('blur', recenter)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', recenter, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onPointer)
      document.documentElement.removeEventListener('pointerleave', recenter)
      window.removeEventListener('blur', recenter)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', recenter)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
}
