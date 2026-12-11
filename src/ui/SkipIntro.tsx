import { content } from '../content'
import { useWrap } from '../state/store'

export function SkipIntro() {
  const phase = useWrap((s) => s.phase)
  const requestSkip = useWrap((s) => s.requestSkip)
  if (phase !== 'intro') return null
  return <button className="chip skip" onClick={requestSkip}>{content.ui.skipIntro}</button>
}
