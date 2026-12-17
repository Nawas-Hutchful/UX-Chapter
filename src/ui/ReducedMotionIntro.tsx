import { useEffect, useMemo } from 'react'
import { asset, content } from '../content'
import { screenTileDataUrl } from '../lib/screenTiles'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useWrap } from '../state/store'

const DURATION_MS = 1500

/** prefers-reduced-motion: a gentle 1.5 s crossfade of 5 memories, then the closed door. */
export function ReducedMotionIntro() {
  const reduced = useReducedMotion()
  const phase = useWrap((s) => s.phase)
  const introRun = useWrap((s) => s.introRun)
  const finishIntro = useWrap((s) => s.finishIntro)
  const active = reduced && phase === 'intro'

  const images = useMemo(() => {
    if (!active) return []
    if (content.memories.length) return content.memories.slice(0, 5).map((m) => ({ src: asset(m.src), alt: m.alt }))
    return [0, 2, 3, 5, 7].map((i) => ({ src: screenTileDataUrl(content.screens[i], i), alt: content.screens[i].alt }))
  }, [active])

  useEffect(() => {
    if (!active) return
    const id = window.setTimeout(finishIntro, DURATION_MS + 400)
    return () => window.clearTimeout(id)
  }, [active, introRun, finishIntro])

  if (!active) return null
  return (
    <div className="rm-intro" key={introRun}>
      {images.map((img, i) => (
        <img key={i} src={img.src} alt={img.alt} style={{ animationDelay: `${(i * DURATION_MS) / images.length}ms`, animationDuration: `${(DURATION_MS / images.length) * 1.6}ms` }} />
      ))}
    </div>
  )
}
