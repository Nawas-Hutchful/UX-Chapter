import { useEffect } from 'react'
import { useWrap } from '../state/store'
import { Experience } from '../scene/Experience'
import { Loader } from '../ui/Loader'
import { SkipIntro } from '../ui/SkipIntro'
import { DoorButton } from '../ui/DoorButton'
import { ReducedMotionIntro } from '../ui/ReducedMotionIntro'
import { Footer } from '../ui/Footer'
import { HeroTitle } from '../ui/HeroTitle'
import { HallwayUI } from '../ui/HallwayUI'
import { MemoryCard } from '../ui/MemoryCard'
import { EndScreen } from '../ui/EndScreen'
import { useJourneyInput } from '../ui/useJourneyInput'
import { SoundToggle } from '../ui/SoundToggle'
import { useMusic } from '../lib/music'

/** Keep the loader up at least this long so it never flickers. */
const MIN_LOADER_MS = 900

export function App() {
  const assetsReady = useWrap((s) => s.assetsReady)
  const phase = useWrap((s) => s.phase)
  const startIntro = useWrap((s) => s.startIntro)
  useJourneyInput()
  useMusic()

  useEffect(() => {
    if (!assetsReady || phase !== 'loading') return
    const wait = Math.max(0, MIN_LOADER_MS - performance.now())
    const id = window.setTimeout(() => {
      // The intro plays on every visit and every refresh.
      startIntro()
    }, wait)
    return () => window.clearTimeout(id)
  }, [assetsReady, phase, startIntro])

  return (
    <main className={`app phase-${phase}`}>
      <HeroTitle />
      <Experience />
      <DoorButton />
      <HallwayUI />
      <MemoryCard />
      <EndScreen />
      <ReducedMotionIntro />
      <SkipIntro />
      <SoundToggle />
      <Footer />
      <Loader />
    </main>
  )
}
