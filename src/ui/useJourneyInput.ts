import { useEffect } from 'react'
import { MOVE_KEYS, controls, releaseControls } from '../scene/controls'
import { useWrap, type Phase } from '../state/store'
import { isLocked, lockLook, releasedByUs, unlockLook } from '../lib/pointerLock'
import { isTouch } from '../lib/useTouch'

/** Metres walked per wheel pixel (a notch of a mouse wheel is about 100 px: 0.3 m). */
const WHEEL = 0.003
/** How far an upward swipe must go at the closed door before it opens. */
const SWIPE_OPEN = 12
/** Radians of turn per pixel of mouse movement while the mouse is captured (a typical first-person feel). */
const MOUSE_LOOK = 0.0024
/** Radians per pixel of finger drag on touch screens: a drag across a phone turns about 120°. */
const touchLook = () => (Math.PI * 1.1) / Math.max(window.innerWidth, 600)
/** Ignore the odd huge jump some browsers report for a single mouse move. */
const MAX_STEP = 250

/** Where looking around is possible, and so where the mouse stays captured. */
const LOOK_PHASES = new Set<Phase>(['hallway', 'facing'])
const KEEP_LOCK = new Set<Phase>(['hallway', 'facing', 'returning', 'doorOpening'])

/**
 * Keyboard, mouse and touch. At the closed door, scrolling, a swipe up or W/↑/Space opens it.
 * In the hall: WASD or the arrow keys walk (A and D step sideways); moving the mouse looks around
 * first-person style straight away (all the way round while walking, half way round at the shelf).
 * Any click on the scene, or a button that leads back to looking, also captures the mouse so it can
 * keep turning with no screen edge in the way. On touch screens a one-finger drag looks around; the
 * wheel steps forward and back; Esc steps back from the shelf or closes a memory (and gives the mouse back).
 */
export function useJourneyInput() {
  useEffect(() => {
    /** The finger that is dragging the view on a touch screen, and where it was. */
    let drag: { id: number; x: number; y: number; startY: number } | null = null

    const looking = () => LOOK_PHASES.has(useWrap.getState().phase)

    const onKeyDown = (e: KeyboardEvent) => {
      const s = useWrap.getState()
      if (e.key === 'Escape') {
        if (s.phase === 'card') s.closeCard()
        else if (s.phase === 'facing') s.leaveTarget()
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      // Space and Enter belong to whatever button or link has focus.
      const onControl = (e.target as HTMLElement)?.closest?.('button, a, input, textarea, select, [role="dialog"]')
      if (s.phase === 'doorClosed') {
        if (['KeyW', 'ArrowUp', 'PageDown'].includes(e.code) || (e.code === 'Space' && !onControl)) {
          e.preventDefault()
          s.openDoor()
          // A key press counts as a gesture, so the mouse can be captured for looking around inside.
          if (!isTouch()) lockLook()
        }
        return
      }
      if (MOVE_KEYS.has(e.code) && looking()) {
        e.preventDefault()
        controls.keys.add(e.code)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => { controls.keys.delete(e.code) }

    const onWheel = (e: WheelEvent) => {
      const { phase, openDoor } = useWrap.getState()
      if (phase === 'doorClosed' && e.deltaY > 8) openDoor()
      else if (phase === 'hallway') controls.wheel += e.deltaY * WHEEL * (e.deltaMode === 1 ? 33 : 1)
    }

    const onPointerDown = (e: PointerEvent) => {
      // (At the door, a swipe that starts on the door itself counts too.)
      const onScene = e.target instanceof HTMLCanvasElement || (e.target as HTMLElement).classList?.contains('door-hit')
      if (!onScene) return
      // A mouse click is handled on 'click' (below), after the scene has picked what was under the cursor.
      if (e.pointerType === 'mouse') return
      if (drag) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startY: e.clientY }
    }
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (!looking()) return
        // Before the mouse is captured it still turns the view, but only while it is over the scene,
        // so reaching for a button or the nav doesn't swing the room around.
        if (!isLocked() && !(e.target instanceof HTMLCanvasElement)) return
        controls.lookX += Math.max(-MAX_STEP, Math.min(MAX_STEP, e.movementX)) * MOUSE_LOOK
        controls.lookY += Math.max(-MAX_STEP, Math.min(MAX_STEP, e.movementY)) * MOUSE_LOOK
        return
      }
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      const s = useWrap.getState()
      if (s.phase === 'doorClosed' && drag.startY - e.clientY > SWIPE_OPEN) { s.openDoor(); return }
      if (looking()) { controls.lookX += dx * touchLook(); controls.lookY += dy * touchLook() }
    }
    const onPointerUp = (e: PointerEvent) => { if (drag && e.pointerId === drag.id) drag = null }
    // A click on the scene captures the mouse. This runs after the scene's own click handling, so a
    // first click on a screen picks the screen under the cursor rather than the middle of the view.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || !(e.target instanceof HTMLCanvasElement) || isTouch()) return
      if (looking() || useWrap.getState().phase === 'returning') lockLook()
    }

    // Esc while the mouse is captured: the browser gives the mouse back and may keep the key
    // press to itself, so at the shelf treat losing the mouse as Esc and step back.
    const onLockChange = () => {
      if (isLocked()) return
      if (releasedByUs() || !document.hasFocus()) return
      const s = useWrap.getState()
      if (s.phase === 'facing') s.leaveTarget()
    }
    const onBlur = () => { drag = null; releaseControls() }

    // Give the mouse back wherever there is nothing to look around at (a memory card, the door, the end).
    const stopWatching = useWrap.subscribe((s, prev) => {
      if (s.phase !== prev.phase && !KEEP_LOCK.has(s.phase)) unlockLook()
    })

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('click', onClick)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('pointerlockchange', onLockChange)
    return () => {
      stopWatching()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('click', onClick)
      window.removeEventListener('pointercancel', onPointerUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('pointerlockchange', onLockChange)
    }
  }, [])
}
