import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { asset, content, type Screen } from '../content'
import { memoryCardDataUrl } from '../lib/memoryCards'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import { TARGETS } from '../scene/layout'
import { useWrap } from '../state/store'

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

function MemoryBody({ screen, index }: { screen: Screen; index: number }) {
  const shown = useCountUp(screen.stat.value, true)
  const image = useMemo(() => (screen.photo ? asset(screen.photo) : memoryCardDataUrl(screen, index)), [screen, index])
  return (
    <>
      <img className="card__photo" src={image} alt={screen.alt} />
      <div className="card__body">
        <p className="card__eyebrow">{screen.month} · {screen.theme}</p>
        <p className="card__number" aria-hidden="true">{fmt.format(shown)}{screen.stat.suffix}</p>
        <h2 id="card-title" className="card__label">
          <span className="sr-only">{fmt.format(screen.stat.value)}{screen.stat.suffix} </span>
          {screen.stat.label}
        </h2>
        <p className="card__context">{screen.stat.context}</p>
      </div>
    </>
  )
}

/** The wall screen's card: every memory's number at once. */
function YearBody() {
  return (
    <div className="card__body card__body--year">
      <p className="card__eyebrow">{content.chapterName} · {content.year}</p>
      <h2 id="card-title" className="card__title">{content.display.title}</h2>
      <p className="card__context">{content.display.subtitle}</p>
      <ul className="year-grid">
        {content.screens.map((s) => (
          <li key={s.id} style={{ '--c': s.color } as React.CSSProperties}>
            <span className="year-grid__number">{fmt.format(s.stat.value)}{s.stat.suffix}</span>
            <span className="year-grid__label">{s.stat.label}</span>
            <span className="year-grid__month">{s.month} · {s.theme}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The memory behind a screen: photo, a number that counts up, a label and one line of context. */
export function MemoryCard() {
  const phase = useWrap((s) => s.phase)
  const active = useWrap((s) => s.activeTarget)
  const closeCard = useWrap((s) => s.closeCard)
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
    <div className="card-scrim" onClick={(e) => { if (e.target === e.currentTarget) closeCard() }}>
      <div ref={dialog} className={`card ${target.screen ? '' : 'card--year'}`} role="dialog" aria-modal="true" aria-labelledby="card-title" style={{ '--c': color } as React.CSSProperties}>
        <button ref={closeBtn} className="card__close" onClick={closeCard} aria-label={content.ui.close}>✕</button>
        {target.screen ? <MemoryBody screen={target.screen} index={target.index} /> : <YearBody />}
      </div>
    </div>
  )
}
