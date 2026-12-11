import { useProgress } from '@react-three/drei'
import { content } from '../content'
import { useWrap } from '../state/store'

/** Scene 0: black, a thin progress line, "Rewinding 2026…". */
export function Loader() {
  const { progress } = useProgress()
  const phase = useWrap((s) => s.phase)
  return (
    <div className={`loader ${phase === 'loading' ? '' : 'is-done'}`} role="status" aria-live="polite">
      <p className="loader__label">{content.ui.loading}</p>
      <div className="loader__track"><div className="loader__bar" style={{ transform: `scaleX(${progress / 100})` }} /></div>
    </div>
  )
}
