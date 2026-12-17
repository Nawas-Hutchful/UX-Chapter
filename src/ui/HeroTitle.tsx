import { content } from '../content'
import { useWrap } from '../state/store'

/** The hero title above the closed door. Visible once the intro has finished. */
export function HeroTitle() {
  const phase = useWrap((s) => s.phase)
  const { small, large } = content.door.entry
  return (
    <h1 className={`hero-title ${phase === 'doorClosed' ? 'is-visible' : ''}`}>
      <ChapterMark />
      <span className="hero-title__small">{small}</span>
      <span className="hero-title__large">{large}</span>
    </h1>
  )
}

/** The chapter's logo: three stacked orange bars. Decorative, so hidden from screen readers. */
function ChapterMark() {
  return (
    <svg className="hero-title__mark" viewBox="0 0 140 132" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="140" height="14" rx="7" />
      <rect x="0" y="59" width="140" height="14" rx="7" />
      <rect x="0" y="118" width="140" height="14" rx="7" />
    </svg>
  )
}
