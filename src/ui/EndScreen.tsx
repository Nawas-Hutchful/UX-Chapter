import { useEffect, useRef } from 'react'
import { content } from '../content'
import { restRig } from '../scene/Intro/IntroDirector'
import { useWrap } from '../state/store'

/**
 * Through the exit: the screen fades to black while you walk out, then the sign-off
 * and a way back to the door.
 */
export function EndScreen() {
  const phase = useWrap((s) => s.phase)
  const replay = useWrap((s) => s.replay)
  const btn = useRef<HTMLButtonElement>(null)
  const end = phase === 'end'

  useEffect(() => { if (end) btn.current?.focus({ preventScroll: true }) }, [end])

  if (phase !== 'exiting' && !end) return null
  return (
    <section className={`end ${end ? 'is-end' : ''}`} aria-live="polite">
      {end && (
        <div className="end__content">
          <h2 className="end__title">
            <span className="end__small">{content.door.exit.small}</span>
            <span className="end__large">{content.door.exit.large}</span>
          </h2>
          <button ref={btn} className="btn btn--primary" onClick={() => { restRig(); replay() }}>{content.ui.replay}</button>
          <p className="end__credits">{content.credits.join(' · ')}</p>
        </div>
      )}
    </section>
  )
}
