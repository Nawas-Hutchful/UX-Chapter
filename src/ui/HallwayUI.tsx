import { useEffect, useRef } from 'react'
import { content, screenNumber } from '../content'
import { DISPLAY_INDEX, TARGETS } from '../scene/layout'
import { useWrap, type Phase } from '../state/store'
import { useTouch } from '../lib/useTouch'
import { TouchStick } from './TouchStick'
import { lookAgain, usePointerLocked } from '../lib/pointerLock'

/** Phases where a button press should hand the mouse back to looking around. */
const LOOKING_AFTER = new Set<Phase>(['hallway', 'facing', 'returning'])

/** What a target is called in the UI: its number, kicker and title for a tablet, the year for the wall screen. */
export const targetText = (i: number) => {
  const t = TARGETS[i]
  return t.kind === 'screen' && t.screen
    ? { eyebrow: `${screenNumber(i)} · ${t.screen.kicker}`, title: t.screen.title, color: t.screen.color, short: t.screen.tag }
    : { eyebrow: content.display.label, title: content.display.title, color: '#f5efe6', short: content.ui.yearLabel }
}

/**
 * The HTML layer over the hall: how to walk (or, at the shelf, how to move along it), the
 * controls when facing a screen, a thumb stick on touch screens, and a nav of every screen
 * (keyboard and screen-reader access to all of them). There is no exit button: you leave
 * by walking out through the exit.
 */
export function HallwayUI() {
  const phase = useWrap((s) => s.phase)
  const touch = useTouch()
  const locked = usePointerLocked()
  const active = useWrap((s) => s.activeTarget)
  const near = useWrap((s) => s.nearTarget)
  const faceTarget = useWrap((s) => s.faceTarget)
  const openCard = useWrap((s) => s.openCard)
  const leaveTarget = useWrap((s) => s.leaveTarget)
  const openBtn = useRef<HTMLButtonElement>(null)
  /** Run a button's action, then keep looking around with the mouse if it led back into the room. */
  const thenLook = (action: () => void) => () => {
    action()
    if (LOOKING_AFTER.has(useWrap.getState().phase)) lookAgain()
  }

  const inHall = phase === 'hallway' || phase === 'facing' || phase === 'returning' || phase === 'card'
  const facing = phase === 'facing'
  const text = active >= 0 ? targetText(active) : null
  // Touch: the stick and drag. Mouse: how to capture it if it isn't yet, how to walk and look once it is.
  const hint = touch
    ? (facing ? content.ui.shelfHintTouch : content.ui.walkHintTouch)
    : facing
      ? (locked ? content.ui.shelfHint : content.ui.shelfHintFree)
      : (locked ? content.ui.walkHint : content.ui.lookPrompt)
  const looking = phase === 'hallway' || facing

  // Move focus to the main action when a screen is faced (keyboard users land on it).
  useEffect(() => { if (facing) openBtn.current?.focus({ preventScroll: true }) }, [facing, active])

  if (!inHall) return null

  return (
    <>
      {/* Always on while in the hall; it steps up out of the way of the facing controls. */}
      <p className={`walk-hint ${phase === 'card' ? '' : 'is-visible'} ${facing ? 'is-raised' : ''} ${touch ? 'is-touch' : ''}`}>{hint}</p>

      {touch && looking && <TouchStick raised={facing} />}
      {/* Aiming with a mouse: clicks go to what the crosshair is on, and it turns into a hand over anything clickable. */}
      {!touch && looking && (
        <div className="crosshair" aria-hidden="true">
          <svg className="crosshair__hand" viewBox="0 0 24 24">
            <path d="M9.5 3.2a1.6 1.6 0 0 1 3.2 0v6.3l.3-.1a1.6 1.6 0 0 1 2.4 1.2l.3-.1a1.6 1.6 0 0 1 2.4 1.3l.2-.1a1.6 1.6 0 0 1 2.3 1.5V16a6.5 6.5 0 0 1-6.5 6.5h-1.1a6.5 6.5 0 0 1-5-2.4L4.2 15a1.7 1.7 0 0 1 2.5-2.3l2.8 2.6V3.2z" />
          </svg>
        </div>
      )}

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
              <button className="btn" onClick={thenLook(leaveTarget)} tabIndex={facing ? 0 : -1}>{content.ui.back}</button>
            </div>
          </>
        )}
      </div>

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
                  onClick={thenLook(() => faceTarget(t.index))}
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
