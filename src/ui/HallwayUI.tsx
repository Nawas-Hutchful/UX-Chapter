import { useEffect, useRef } from 'react'
import { content, screenNumber } from '../content'
import { DISPLAY_INDEX, TARGETS } from '../scene/layout'
import { useWrap } from '../state/store'
import { useTouch } from '../lib/useTouch'

/** What a target is called in the UI: its number, kicker and title for a tablet, the year for the wall screen. */
export const targetText = (i: number) => {
  const t = TARGETS[i]
  return t.kind === 'screen' && t.screen
    ? { eyebrow: `${screenNumber(i)} · ${t.screen.kicker}`, title: t.screen.title, color: t.screen.color, short: t.screen.tag }
    : { eyebrow: content.display.label, title: content.display.title, color: '#f5efe6', short: content.ui.yearLabel }
}

/**
 * The HTML layer over the hall: a walk hint, the controls when facing a screen, the
 * "Use the exit" button near the back, and a nav of every screen (keyboard and
 * screen-reader access to all of them).
 */
export function HallwayUI() {
  const phase = useWrap((s) => s.phase)
  const touch = useTouch()
  const active = useWrap((s) => s.activeTarget)
  const near = useWrap((s) => s.nearTarget)
  const nearExit = useWrap((s) => s.nearExit)
  const faceTarget = useWrap((s) => s.faceTarget)
  const openCard = useWrap((s) => s.openCard)
  const leaveTarget = useWrap((s) => s.leaveTarget)
  const useExit = useWrap((s) => s.useExit)
  const openBtn = useRef<HTMLButtonElement>(null)

  const inHall = phase === 'hallway' || phase === 'facing' || phase === 'returning' || phase === 'card'
  const facing = phase === 'facing'
  const text = active >= 0 ? targetText(active) : null
  const showExit = phase === 'hallway' && nearExit

  // Move focus to the main action when a screen is faced (keyboard users land on it).
  useEffect(() => { if (facing) openBtn.current?.focus({ preventScroll: true }) }, [facing, active])

  if (!inHall) return null

  return (
    <>
      {/* Always on while in the hall; it steps up out of the way of the facing controls and the exit button. */}
      <p className={`walk-hint ${phase === 'card' ? '' : 'is-visible'} ${facing || showExit ? 'is-raised' : ''}`}>{touch ? content.ui.walkHintTouch : content.ui.walkHint}</p>

      <div className={`facing ${facing && text ? 'is-visible' : ''}`} aria-hidden={!facing}>
        {text && (
          <>
            <div className="facing__text">
              <p className="facing__eyebrow">{text.eyebrow}</p>
              <h2 className="facing__title">{text.title}</h2>
              <p className="sr-only">{content.ui.facingHint}</p>
            </div>
            <div className="facing__actions">
              <button ref={openBtn} className="btn btn--primary" onClick={openCard} tabIndex={facing ? 0 : -1}>{content.ui.openMemory}</button>
              <button className="btn" onClick={leaveTarget} tabIndex={facing ? 0 : -1}>{content.ui.back}</button>
            </div>
          </>
        )}
      </div>

      <button className={`exit-btn ${showExit ? 'is-visible' : ''}`} onClick={useExit} tabIndex={showExit ? 0 : -1} aria-hidden={!showExit}>
        <span className="exit-btn__sign" aria-hidden="true">→</span>
        {content.ui.useExit}
      </button>

      <nav className="memory-nav" aria-label={content.ui.hallwayNav}>
        <ol>
          {TARGETS.map((t) => {
            const tx = targetText(t.index)
            const current = t.index === (facing || phase === 'card' ? active : near)
            return (
              <li key={t.index} className={t.index === DISPLAY_INDEX ? 'memory-nav__year' : undefined}>
                <button
                  className={`memory-nav__item ${current ? 'is-current' : ''}`}
                  style={{ '--c': tx.color } as React.CSSProperties}
                  onClick={() => faceTarget(t.index)}
                  aria-label={`${tx.eyebrow}: ${tx.title}`}
                  aria-current={t.index === active && facing ? 'true' : undefined}
                >
                  <span className="memory-nav__dot" />
                  <span className="memory-nav__label">{tx.short}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
    </>
  )
}
