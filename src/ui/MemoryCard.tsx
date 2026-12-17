import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { asset, content, screenNumber, type Photo, type Screen } from '../content'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import { TARGETS } from '../scene/layout'
import { useWrap } from '../state/store'
import { lookAgain } from '../lib/pointerLock'

const fmt = new Intl.NumberFormat('en')

/** Count up to `target` over ~1 s when `run` turns true; instant with reduced motion. */
function useCountUp(target: number, run: boolean) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    if (!run) return
    if (prefersReducedMotion()) { setShown(target); return }
    const o = { v: 0 }
    setShown(0)
    const tw = gsap.to(o, { v: target, duration: 1.1, ease: 'power2.out', delay: 0.15, onUpdate: () => setShown(Math.round(o.v)) })
    return () => { tw.kill() }
  }, [target, run])
  return shown
}

/** The meetup photos: one big, with a row of small ones to switch between them. */
function Gallery({ photos }: { photos: Photo[] }) {
  const [shown, setShown] = useState(0)
  const photo = photos[shown]
  return (
    <div className="gallery">
      <img className="gallery__main" src={asset(photo.src)} alt={photo.alt} decoding="async" />
      {photos.length > 1 && (
        <div className="gallery__thumbs">
          {photos.map((p, i) => (
            <button
              key={p.src}
              className={`gallery__thumb ${i === shown ? 'is-current' : ''}`}
              onClick={() => setShown(i)}
              aria-label={`${content.ui.showPhoto} ${i + 1} / ${photos.length}`}
              aria-pressed={i === shown}
            >
              <img src={asset(p.thumb)} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** The left half of a card: the photos or picture if there are any, otherwise the stat, quote or screen number, big. */
function Lead({ screen, index }: { screen: Screen; index: number }) {
  const shown = useCountUp(screen.stat?.value ?? 0, Boolean(screen.stat))
  if (screen.photos?.length) return <div className="card__lead card__lead--media"><Gallery photos={screen.photos} /></div>
  if (screen.backdrop) {
    return (
      <div className="card__lead card__lead--media">
        <img className="card__backdrop" src={asset(screen.backdrop.src)} alt={screen.backdrop.alt} decoding="async" />
      </div>
    )
  }
  return (
    <div className="card__lead">
      <p className="card__lead-tag">{screen.tag}</p>
      {screen.stat ? (
        <p className="card__stat">
          <span className="card__number" aria-hidden="true">{fmt.format(shown)}{screen.stat.suffix}</span>
          <span className="card__stat-label">
            <span className="sr-only">{fmt.format(screen.stat.value)}{screen.stat.suffix} </span>
            {screen.stat.label}
          </span>
        </p>
      ) : screen.quote ? (
        <figure className="card__quote">
          <blockquote>“{screen.quote}”</blockquote>
          {screen.quoteBy && <figcaption>— {screen.quoteBy}</figcaption>}
        </figure>
      ) : (
        <p className="card__number card__number--screen" aria-hidden="true">{screenNumber(index)}</p>
      )}
    </div>
  )
}

function MemoryBody({ screen, index }: { screen: Screen; index: number }) {
  return (
    <>
      <Lead screen={screen} index={index} />
      <div className="card__body">
        <p className="card__eyebrow">{screenNumber(index)} · {screen.kicker}</p>
        <h2 id="card-title" className="card__title">{screen.title}</h2>
        <p className="card__context">{screen.body}</p>
        {screen.points?.length ? (
          <ul className="card__points">
            {screen.points.map((p) => (
              <li key={p.label}><strong>{p.label}</strong> {p.text}</li>
            ))}
          </ul>
        ) : null}
        {screen.takeaway && (
          <p className="card__takeaway"><span>{content.ui.takeaway}</span>{screen.takeaway}</p>
        )}
      </div>
    </>
  )
}

/** The wall screen's card: every moment of the year at once. */
function YearBody() {
  return (
    <div className="card__body card__body--year">
      <p className="card__eyebrow">{content.chapterName} · {content.year}</p>
      <h2 id="card-title" className="card__title">{content.display.title}</h2>
      <p className="card__context">{content.display.subtitle}</p>
      <ul className="year-grid">
        {content.screens.map((s, i) => (
          <li key={s.id} style={{ '--c': s.color } as React.CSSProperties}>
            <span className="year-grid__number">{screenNumber(i)}</span>
            <span className="year-grid__label">{s.title}</span>
            <span className="year-grid__month">{s.kicker}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The memory behind a screen: its photos, stat (counting up) or quote, title, story and list. */
export function MemoryCard() {
  const phase = useWrap((s) => s.phase)
  const active = useWrap((s) => s.activeTarget)
  const closeCard = useWrap((s) => s.closeCard)
  /** Closing with a click hands the mouse straight back to looking around. */
  const close = () => { closeCard(); lookAgain() }
  const open = phase === 'card' && active >= 0
  const target = active >= 0 ? TARGETS[active] : null
  const dialog = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  // Focus moves into the card, is trapped there, and returns when it closes.
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    closeBtn.current?.focus({ preventScroll: true })
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialog.current) return
      const items = dialog.current.querySelectorAll<HTMLElement>('button, a[href]')
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', trap)
    return () => { document.removeEventListener('keydown', trap); before?.focus?.({ preventScroll: true }) }
  }, [open])

  if (!open || !target) return null
  const color = target.screen?.color ?? '#c9a050'

  return (
    <div className="card-scrim" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      <div ref={dialog} className={`card ${target.screen ? 'card--memory' : 'card--year'}`} role="dialog" aria-modal="true" aria-labelledby="card-title" style={{ '--c': color } as React.CSSProperties}>
        <button ref={closeBtn} className="card__close" onClick={close} aria-label={content.ui.close}>✕</button>
        {target.screen ? <MemoryBody screen={target.screen} index={target.index} /> : <YearBody />}
      </div>
    </div>
  )
}
