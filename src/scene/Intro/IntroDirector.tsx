import { useEffect } from 'react'
import gsap from 'gsap'
import { useWrap } from '../../state/store'
import { prefersReducedMotion } from '../../lib/useReducedMotion'
import { CAMERA } from '../layout'
import { doorPose } from '../JourneyDirector'
import { rig } from '../rig'

/** Door open angle during the rewind: swung ~100° into the hall. */
const OPEN = -1.75

export const restRig = () => {
  Object.assign(rig, doorPose())
  rig.walk = 0
  rig.walkTarget = 0
  rig.doorAngle = 0
  rig.glow = 0
  rig.flood = 0
  rig.flashing = false
  rig.introFx = 0
  rig.shake = 0
}

/**
 * Scene 1, the memory rewind (SPEC.md section 3). ~5.4 s:
 *  0.0  camera deep in the hall, by the exit, flying backward fast, easing out
 *  ~2.1 camera backs out through the open doorway; frames stop flashing
 *  3.0  the door starts to swing shut, accelerating
 *  3.95 it hits the stop: small rebound, camera nudge
 *  4.4  settled; the glow leaking from the gap dies by 5.3
 */
export function IntroDirector() {
  const phase = useWrap((s) => s.phase)
  const introRun = useWrap((s) => s.introRun)
  const skipRequested = useWrap((s) => s.skipRequested)
  const finishIntro = useWrap((s) => s.finishIntro)

  useEffect(() => {
    if (phase !== 'intro') return
    // Reduced motion: the HTML crossfade plays instead (ui/ReducedMotionIntro).
    if (prefersReducedMotion()) { restRig(); return }

    restRig()
    rig.camZ = CAMERA.startZ
    rig.doorAngle = OPEN
    rig.flashing = true
    rig.introFx = 1

    const tl = gsap.timeline({ onComplete: () => { restRig(); finishIntro() } })
    tl.to(rig, { camZ: CAMERA.restZ, duration: 4.4, ease: 'power3.out' }, 0)
      .set(rig, { flashing: false }, 2.2)
      .to(rig, { introFx: 0, duration: 0.6 }, 2.6)
      .to(rig, { glow: 1, duration: 0.6, ease: 'power1.in' }, 3.35)
      .to(rig, { doorAngle: 0, duration: 0.95, ease: 'power3.in' }, 3.0)
      .set(rig, { shake: 1 }, 3.95)
      .to(rig, { doorAngle: -0.045, duration: 0.13, ease: 'power2.out' }, 3.95)
      .to(rig, { doorAngle: 0, duration: 0.3, ease: 'power2.in' }, 4.08)
      .to(rig, { glow: 0, duration: 0.95, ease: 'power2.in' }, 4.35)
      .to({}, { duration: 0.1 }, 5.3)
    if (import.meta.env.DEV) Object.assign(window, { __intro: tl })
    return () => { tl.kill() }
  }, [phase, introRun, finishIntro])

  // Skip: jump straight to the closed door.
  useEffect(() => {
    if (phase === 'intro' && skipRequested) { restRig(); finishIntro() }
  }, [phase, skipRequested, finishIntro])

  return null
}
