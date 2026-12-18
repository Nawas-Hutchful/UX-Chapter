import { content } from '../content'
import { MUSIC_PHASES, setMusicOff, useMusicOff } from '../lib/music'
import { useWrap } from '../state/store'

/** A speaker button in the corner: music on or off (the M key does the same). */
export function SoundToggle() {
  const phase = useWrap((s) => s.phase)
  const off = useMusicOff()
  if (!MUSIC_PHASES.has(phase)) return null
  const label = off ? content.ui.soundOn : content.ui.soundOff
  return (
    <button className={`chip sound ${off ? 'is-off' : ''}`} onClick={() => setMusicOff(!off)} aria-label={label} aria-pressed={!off} aria-keyshortcuts="M" title={`${label} (M)`}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path className="sound__speaker" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
        {off ? (
          <path className="sound__wave" d="M16 9.5l5 5M21 9.5l-5 5" />
        ) : (
          <>
            <path className="sound__wave" d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path className="sound__wave" d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8" />
          </>
        )}
      </svg>
    </button>
  )
}
