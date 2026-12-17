import { content } from '../content'
import { useWrap } from '../state/store'
import { useTouch } from '../lib/useTouch'
import { lockLook } from '../lib/pointerLock'

/** Scene 2 hit target: a real, focusable button laid over the door. Click or tap, Enter or Space opens it. */
export function DoorButton() {
  const phase = useWrap((s) => s.phase)
  const openDoor = useWrap((s) => s.openDoor)
  const touch = useTouch()
  const active = phase === 'doorClosed'

  return (
    <>
      <button className="door-hit" aria-label={content.ui.doorLabel} disabled={!active} onClick={() => { openDoor(); if (!touch) lockLook() }} />
      <div className={`hint ${active ? 'is-visible' : ''}`} aria-hidden={!active}>
        <span>{touch ? content.hintTouch : content.hint}</span>
        <span className="hint__cue" aria-hidden="true" />
      </div>
    </>
  )
}
