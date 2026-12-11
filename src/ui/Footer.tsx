import { content } from '../content'
import { useWrap } from '../state/store'

export function Footer() {
  const phase = useWrap((s) => s.phase)
  const startIntro = useWrap((s) => s.startIntro)
  if (phase !== 'doorClosed') return null
  return (
    <footer className="footer">
      <button className="link" onClick={startIntro}>{content.ui.replayIntro}</button>
    </footer>
  )
}
