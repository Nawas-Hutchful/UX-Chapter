import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import { useWrap } from '../state/store'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import {
  CAMERA, ENTRY_POSE, EXIT_THROUGH, LEAVE, MOVE, PLATFORM_Y, TARGETS, WALK,
  collide, facingDistance, nearAngle, nearestTarget, onPlatform, railFor, type Rail,
} from './layout'
import { controls, moveIntent, releaseControls, takeLook } from './controls'
import { rig } from './rig'

const DOOR_OPEN = -1.75
/** At the shelf: how far you can turn away from it (90° each way, so half way round) and look up or down. */
const SHELF_LOOK = { yaw: Math.PI / 2, pitch: 0.7 }
/** At the shelf: moving along it (m/s) and stepping closer or back (m/s). */
const SHELF_MOVE = { along: 1.3, depth: 1.2 }
/** How far "Back to the room" steps you away from the shelf. */
const STEP_BACK = 1.0

const ease = (rate: number, dt: number) => 1 - Math.exp(-dt * rate)
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const aspectNow = () => window.innerWidth / window.innerHeight

// Handles for checking poses by hand in the dev build.
if (import.meta.env.DEV) Object.assign(window, { __rig: rig, __wrap: useWrap, __controls: controls })

/**
 * Opening the door; walking around the hall freely (keys to move, the mouse to look); stepping up
 * to the shelf and moving along it; stepping back; walking out through the exit or back out
 * through the door.
 */
export function JourneyDirector() {
  const phase = useWrap((s) => s.phase)
  const focusRun = useWrap((s) => s.focusRun)
  /** Walking speed, eased so starting and stopping feel smooth. */
  const vel = useRef({ x: 0, z: 0 })
  /** Where you are at the shelf, once the walk over to it has finished. */
  const shelf = useRef<{ rail: Rail; s: number; distance: number; yaw: number; pitch: number; speed: number } | null>(null)

  // The latch gives, the door swings inward, the hall's light floods out, the camera walks in.
  useEffect(() => {
    if (phase !== 'doorOpening') return
    const done = () => useWrap.getState().enterHallway()
    if (prefersReducedMotion()) {
      Object.assign(rig, { doorAngle: DOOR_OPEN, flood: 1 }, ENTRY_POSE)
      done()
      return
    }
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { doorAngle: -0.03, duration: 0.2, ease: 'power2.out' }, 0)
      .to(rig, { doorAngle: DOOR_OPEN, duration: 1.4, ease: 'power2.inOut' }, 0.2)
      .to(rig, { flood: 1, duration: 1.1, ease: 'power1.out' }, 0.35)
      .to(rig, { camZ: ENTRY_POSE.camZ, duration: 2.3, ease: 'power2.inOut' }, 0.75)
      .to(rig, { camX: ENTRY_POSE.camX, camY: ENTRY_POSE.camY, fov: ENTRY_POSE.fov, yaw: ENTRY_POSE.yaw, duration: 2.0, ease: 'power2.inOut' }, 0.95)
    if (import.meta.env.DEV) Object.assign(window, { __door: tl })
    return () => { tl.kill() }
  }, [phase])

  // Walking back out through the doorway: the door swings shut behind you.
  useEffect(() => {
    if (phase !== 'doorClosing') return
    releaseControls()
    const done = () => useWrap.getState().doorShut()
    if (prefersReducedMotion()) {
      Object.assign(rig, doorPose(), { doorAngle: 0, flood: 0, glow: 0 })
      done()
      return
    }
    const pose = doorPose()
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { camZ: pose.camZ, duration: 2.0, ease: 'power2.inOut' }, 0)
      // Turn back round to face the door as you back out into the dark room.
      .to(rig, { camX: 0, yaw: nearAngle(rig.yaw, 0), pitch: 0, duration: 1.2, ease: 'power2.inOut' }, 0)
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

  // Step up to a screen: walk over to stand in front of it, then take over on the rail.
  useEffect(() => {
    if (focusRun === 0) return
    const { phase: p, activeTarget } = useWrap.getState()
    if (p !== 'facing') return
    shelf.current = null
    vel.current = { x: 0, z: 0 }
    const target = TARGETS[activeTarget]
    const rail = railFor(activeTarget)
    const aspect = aspectNow()
    const distance = facingDistance(target, aspect)
    const s = rail.sOf(activeTarget)
    const pose = rail.pose(s, distance, aspect)
    const arrive = () => {
      shelf.current = { rail, s, distance, yaw: 0, pitch: 0, speed: 0 }
      const st = useWrap.getState()
      if (st.cardOnArrive) { useWrap.setState({ cardOnArrive: false }); st.openCard() }
    }
    const end = { camX: pose.camX, camY: pose.camY, camZ: pose.camZ, yaw: nearAngle(rig.yaw, pose.yaw), pitch: pose.pitch, fov: pose.fov }
    if (prefersReducedMotion()) { Object.assign(rig, end); arrive(); return }
    takeLook()
    const tl = gsap.timeline({ onComplete: arrive })
    tl.to(rig, { camX: end.camX, camZ: end.camZ, duration: 1.3, ease: 'power2.inOut' }, 0)
      .to(rig, { camY: end.camY, yaw: end.yaw, pitch: end.pitch, fov: end.fov, duration: 1.15, ease: 'power2.inOut' }, 0.15)
    return () => { tl.kill() }
  }, [focusRun])

  // Back to the room: step back from the shelf and walk freely again.
  useEffect(() => {
    if (phase !== 'returning') return
    // Straight back from the shelf, whichever way you happen to be looking along it.
    const sh = shelf.current
    const away = sh ? sh.rail.pose(sh.s, sh.distance, aspectNow()).yaw : rig.yaw
    shelf.current = null
    const back = collide({ x: rig.camX + Math.sin(away) * STEP_BACK, z: rig.camZ + Math.cos(away) * STEP_BACK })
    const end = { camX: back.x, camZ: back.z, camY: eyeHeight(back.x, back.z), pitch: 0, fov: WALK.fov }
    const done = () => useWrap.getState().enterHallway()
    if (prefersReducedMotion()) { Object.assign(rig, end); done(); return }
    const tw = gsap.to(rig, { ...end, duration: 0.8, ease: 'power2.inOut', onComplete: done })
    return () => { tw.kill() }
  }, [phase])

  // Through the exit: carry on along the passage beyond it while the screen fades to black.
  useEffect(() => {
    if (phase !== 'exiting') return
    releaseControls()
    const done = () => useWrap.getState().exitDone()
    const end = { ...EXIT_THROUGH, yaw: nearAngle(rig.yaw, EXIT_THROUGH.yaw) }
    if (prefersReducedMotion()) { Object.assign(rig, end); done(); return }
    const tl = gsap.timeline({ onComplete: done })
    tl.to(rig, { camX: end.camX, yaw: end.yaw, pitch: 0, duration: 0.9, ease: 'power2.out' }, 0)
      .to(rig, { camZ: end.camZ, duration: 2.2, ease: 'power1.in' }, 0)
    if (import.meta.env.DEV) Object.assign(window, { __exit: tl })
    return () => { tl.kill() }
  }, [phase])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const state = useWrap.getState()

    if (state.phase === 'hallway') {
      // Look: drag turns you all the way round; up and down stops short of straight up or down.
      const look = takeLook()
      rig.yaw -= look.x
      rig.pitch = clamp(rig.pitch - look.y, -MOVE.maxPitch, MOVE.maxPitch)

      // Move: forward and back along where you look, A/D (or the stick) sideways.
      const intent = moveIntent()
      const fx = -Math.sin(rig.yaw)
      const fz = -Math.cos(rig.yaw)
      const v = vel.current
      const e = ease(10, dt)
      v.x += ((fx * intent.y + -fz * intent.x) * MOVE.speed - v.x) * e
      v.z += ((fz * intent.y + fx * intent.x) * MOVE.speed - v.z) * e
      // The wheel walks a little way forward or back, at walking pace.
      const wheel = clamp(controls.wheel, -1.5, 1.5)
      const step = clamp(wheel, -MOVE.speed * dt, MOVE.speed * dt)
      controls.wheel = wheel - step

      const p = { x: rig.camX + v.x * dt + fx * step, z: rig.camZ + v.z * dt + fz * step }
      // Stepping through a doorway takes you out of the hall.
      if (p.z < LEAVE.exit.z && p.x > LEAVE.exit.x0 && p.x < LEAVE.exit.x1) { state.exitThrough(); return }
      if (p.z > LEAVE.door.z && Math.abs(p.x) < LEAVE.door.half) { state.closeDoor(); return }
      collide(p)
      rig.camX = p.x
      rig.camZ = p.z
      // Step up onto the platform in front of the memory lab.
      rig.camY += (eyeHeight(p.x, p.z) - rig.camY) * ease(10, dt)
      state.setNearTarget(nearestTarget(p.x, p.z))
      return
    }

    if (state.phase === 'facing' && shelf.current) {
      const sh = shelf.current
      const aspect = aspectNow()
      // Look: turn up to 90° either way from the shelf, to take in the rest of it.
      const look = takeLook()
      sh.yaw = clamp(sh.yaw - look.x, -SHELF_LOOK.yaw, SHELF_LOOK.yaw)
      sh.pitch = clamp(sh.pitch - look.y, -SHELF_LOOK.pitch, SHELF_LOOK.pitch)

      // Move: left and right along the shelf, forward and back to step closer or away.
      const intent = moveIntent()
      const here = sh.rail.pose(sh.s, sh.distance, aspect)
      // Which way along the rail is "right" in the view facing the shelf.
      const dir = Math.sign(Math.cos(here.yaw) * here.tx - Math.sin(here.yaw) * here.tz) || 1
      sh.speed += (intent.x * dir * SHELF_MOVE.along - sh.speed) * ease(10, dt)
      sh.s = clamp((sh.s) + (sh.speed * dt) / sh.rail.length, sh.rail.min, sh.rail.max)
      sh.distance = clamp(sh.distance - intent.y * SHELF_MOVE.depth * dt, sh.rail.distance.min, Math.max(sh.rail.distance.max, sh.distance))

      const pose = sh.rail.pose(sh.s, sh.distance, aspect)
      rig.camX = pose.camX
      rig.camY = pose.camY
      rig.camZ = pose.camZ
      rig.yaw = nearAngle(rig.yaw, pose.yaw + sh.yaw)
      rig.pitch = pose.pitch + sh.pitch
      rig.fov = pose.fov
      state.setActiveTarget(sh.rail.nearest(sh.s))
      state.setNearTarget(state.activeTarget)
      return
    }

    // Anything else (a tween is moving the camera, or a card is open): drop stray input.
    takeLook()
    controls.wheel = 0
    vel.current.x = 0
    vel.current.z = 0
    if (state.phase === 'card') state.setNearTarget(state.activeTarget)
  })

  return null
}

/** Eye height at a floor point: a step higher up on the platform. */
const eyeHeight = (x: number, z: number) => WALK.y + (onPlatform(x, z) ? PLATFORM_Y : 0)

/** The resting pose at the closed door. */
export const doorPose = () => ({ camX: 0, camY: CAMERA.y, camZ: CAMERA.restZ, yaw: 0, pitch: 0, fov: CAMERA.fov })
