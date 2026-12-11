import { content } from '../content'
import { useWrap } from '../state/store'

/** The hero title above the closed door. Visible once the intro has finished. */
export function HeroTitle() {
  const phase = useWrap((s) => s.phase)
  const { small, large } = content.door.entry
  return (
    <h1 className={`hero-title ${phase === 'doorClosed' ? 'is-visible' : ''}`}>
      <span className="hero-title__small">{small}</span>
      <span className="hero-title__large">{large}</span>
    </h1>
  )
}
