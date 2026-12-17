import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import { useWrap } from '../state/store'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import { CAMERA, EXIT_POSES, EXIT_ZONE, TARGETS, facingPose, nearestTarget, targetWalkU, walkPose } from './layout'
import { rig } from './rig'

const DOOR_OPEN = -1.75

// Handles for checking poses by hand in the dev build.
if (import.meta.env.DEV) Object.assign(window, { __rig: rig, __wrap: useWrap })

/**
 * Opening the door, walking the hall with scroll, stepping up to a screen and back,
 * walking out through the exit, and walking back out through the door.
 */
export function JourneyDirector() {
  const phase = useWrap((s) => s.phase)
  const activeTarget = useWrap((s) => s.activeTarget)

  // The latch gives, the door swings inward, the hall's light floods out, the camera walks in.
  useEffect(() => {
    if (phase !== 'doorOpening') return
    const start = walkPose(0)
    const done = () => { rig.walk = 0; rig.walkTarget = 0; useWrap.getState().enterHallway() }
    if (prefersReducedMotion()) {
      Object.assign(rig, { doorAngle: DOOR_OPEN, flood: 1 }, start)
      done()
      return
    }
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { doorAngle: -0.03, duration: 0.2, ease: 'power2.out' }, 0)
      .to(rig, { doorAngle: DOOR_OPEN, duration: 1.4, ease: 'power2.inOut' }, 0.2)
      .to(rig, { flood: 1, duration: 1.1, ease: 'power1.out' }, 0.35)
      .to(rig, { camZ: start.camZ, duration: 2.3, ease: 'power2.inOut' }, 0.75)
      .to(rig, { camX: start.camX, camY: start.camY, fov: start.fov, yaw: start.yaw, duration: 2.0, ease: 'power2.inOut' }, 0.95)
    if (import.meta.env.DEV) Object.assign(window, { __door: tl })
    return () => { tl.kill() }
  }, [phase])

  // In reverse: scrolling back past the entrance walks you out and the door swings shut.
  useEffect(() => {
    if (phase !== 'doorClosing') return
    const done = () => { rig.walk = 0; rig.walkTarget = 0; useWrap.getState().doorShut() }
    if (prefersReducedMotion()) {
      Object.assign(rig, doorPose(), { doorAngle: 0, flood: 0, glow: 0 })
      done()
      return
    }
    const pose = doorPose()
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { camZ: pose.camZ, duration: 2.0, ease: 'power2.inOut' }, 0)
      .to(rig, { camX: 0, yaw: 0, pitch: 0, duration: 0.8, ease: 'power2.out' }, 0)
      .to(rig, { camY: pose.camY, fov: pose.fov, duration: 1.8, ease: 'power2.inOut' }, 0.15)
      // Once you are through the doorway it swings shut, hits the stop and settles.
      .to(rig, { doorAngle: 0, duration: 0.95, ease: 'power3.in' }, 1.15)
      .to(rig, { flood: 0, duration: 0.9, ease: 'power2.in' }, 1.2)
      .to(rig, { glow: 1, duration: 0.5, ease: 'power1.in' }, 1.6)
      .set(rig, { shake: 0.8 }, 2.1)
      .to(rig, { doorAngle: -0.04, duration: 0.12, ease: 'power2.out' }, 2.1)
      .to(rig, { doorAngle: 0, duration: 0.28, ease: 'power2.in' }, 2.22)
      .to(rig, { glow: 0, duration: 0.8, ease: 'power2.in' }, 2.45)
    if (import.meta.env.DEV) Object.assign(window, { __close: tl })
    return () => { tl.kill() }
  }, [phase])

  // Step up to a screen, or step back onto the walk.
  useEffect(() => {
    if (phase !== 'facing' && phase !== 'returning') return
    const reduced = prefersReducedMotion()
    if (phase === 'facing') {
      const aspect = window.innerWidth / window.innerHeight
      const pose = facingPose(TARGETS[activeTarget], aspect)
      // "Back" returns to the nearest point of the walk, not wherever you clicked from.
      rig.walk = rig.walkTarget = targetWalkU(activeTarget, aspect)
      if (reduced) { Object.assign(rig, pose); return }
      const tl = gsap.timeline()
      tl.to(rig, { camX: pose.camX, camZ: pose.camZ, duration: 1.3, ease: 'power2.inOut' }, 0)
        .to(rig, { camY: pose.camY, yaw: pose.yaw, pitch: pose.pitch, fov: pose.fov, duration: 1.15, ease: 'power2.inOut' }, 0.15)
      return () => { tl.kill() }
    }
    const done = () => useWrap.getState().enterHallway()
    const pose = walkPose(rig.walk, window.innerWidth / window.innerHeight)
    if (reduced) { Object.assign(rig, pose); done(); return }
    const tw = gsap.to(rig, { ...pose, duration: 1.0, ease: 'power2.inOut', onComplete: done })
    return () => { tw.kill() }
  }, [phase, activeTarget])

  // Use the exit: walk up to the opening and through it, while the screen fades to black.
  useEffect(() => {
    if (phase !== 'exiting') return
    const done = () => useWrap.getState().exitDone()
    if (prefersReducedMotion()) {
      Object.assign(rig, EXIT_POSES.approach, EXIT_POSES.through)
      done()
      return
    }
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { ...EXIT_POSES.approach, duration: 1.5, ease: 'power2.inOut' }, 0)
      .to(rig, { ...EXIT_POSES.through, duration: 1.8, ease: 'power1.in' }, 1.4)
    if (import.meta.env.DEV) Object.assign(window, { __exit: tl })
    return () => { tl.kill() }
  }, [phase])

  // Scroll walking: glide along the path toward the target (reduced motion: jump there).
  useFrame((_, dt) => {
    const state = useWrap.getState()
    if (state.phase === 'hallway') {
      rig.walkTarget = Math.min(1, Math.max(0, rig.walkTarget))
      if (prefersReducedMotion()) rig.walk = rig.walkTarget
      else rig.walk += (rig.walkTarget - rig.walk) * (1 - Math.exp(-dt * 3))
      const aspect = window.innerWidth / window.innerHeight
      Object.assign(rig, walkPose(rig.walk, aspect))
      state.setNearTarget(nearestTarget(rig.walk, aspect))
      state.setNearExit(rig.walk >= EXIT_ZONE[0] && rig.walk <= EXIT_ZONE[1])
    } else if (state.phase === 'facing' || state.phase === 'card') {
      state.setNearTarget(state.activeTarget)
    }
  })

  return null
}

/** The resting pose at the closed door. */
export const doorPose = () => ({ camX: 0, camY: CAMERA.y, camZ: CAMERA.restZ, yaw: 0, pitch: 0, fov: CAMERA.fov })
