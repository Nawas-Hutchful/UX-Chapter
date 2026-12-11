import { content } from '../content'
import { useWrap } from '../state/store'

/** Scene 2 hit target: a real, focusable button laid over the door. Click, Enter or Space opens it. */
export function DoorButton() {
  const phase = useWrap((s) => s.phase)
  const openDoor = useWrap((s) => s.openDoor)
  const active = phase === 'doorClosed'

  return (
    <>
      <button className="door-hit" aria-label={content.ui.doorLabel} disabled={!active} onClick={openDoor} />
      <div className={`hint ${active ? 'is-visible' : ''}`} aria-hidden={!active}>
        <span>{content.hint}</span>
        <span className="hint__cue" aria-hidden="true" />
      </div>
    </>
  )
}
