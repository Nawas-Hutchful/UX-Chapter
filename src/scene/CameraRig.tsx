import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { prefersReducedMotion } from '../lib/useReducedMotion'
import { useWrap, type Phase } from '../state/store'
import { rig } from './rig'

/**
 * How much the pointer look-around applies in each phase: full while walking, a hint while
 * facing a screen (enough to glance around), none at the door or with a card open.
 */
const LOOK_WEIGHT: Partial<Record<Phase, number>> = { hallway: 1, returning: 0.6, facing: 0.35, exiting: 0.3 }
/** Look-around range: turn up to ~13° left/right and ~6° up/down, plus a small sideways lean. */
const LOOK = { yaw: 0.23, pitch: 0.1, lean: 0.12 }

/** Where the walk lens widens on tall screens (it stays as set at the door and in close-ups). */
const WIDEN: Partial<Record<Phase, number>> = { hallway: 1, returning: 1, exiting: 1 }
/** The widest vertical lens to allow, in degrees: past this the room starts to look stretched. */
const MAX_FOV = 76

/**
 * The lens for a viewport: on a portrait screen a landscape lens sees a thin slice of the
 * hall, so widen it until it shows what a square screen would, up to MAX_FOV.
 */
export function walkFov(fov: number, aspect: number) {
  if (aspect >= 1) return fov
  const wide = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) / aspect))
  return Math.max(fov, Math.min(MAX_FOV, wide))
}

/** Places the camera from the rig each frame and derives speed for the rewind effects. */
export function CameraRig() {
  const last = useRef(new THREE.Vector3(rig.camX, rig.camY, rig.camZ))
  const look = useRef({ x: 0, y: 0, w: 0 })
  const widen = useRef(0)

  useFrame(({ camera, clock, size }, dt) => {
    const t = clock.elapsedTime
    const d = Math.max(dt, 1 / 240)
    const v = Math.hypot(rig.camX - last.current.x, rig.camZ - last.current.z) / d
    last.current.set(rig.camX, rig.camY, rig.camZ)
    rig.speed += (v - rig.speed) * Math.min(1, d * 12)

    rig.shake *= Math.exp(-d * 7)
    const shake = rig.shake * 0.018
    // A very slight sway while moving inside the hallway; none at the door, no head-bob.
    const moving = rig.camZ < 0 ? Math.min(rig.speed / 3, 1) : 0
    const k = rig.introFx * Math.min(rig.speed / 28, 1)

    // Pointer look-around, eased so it feels like turning your head rather than a cursor.
    const l = look.current
    const weight = prefersReducedMotion() ? 0 : (LOOK_WEIGHT[useWrap.getState().phase] ?? 0)
    l.w += (weight - l.w) * Math.min(1, d * 2.5)
    l.x += (rig.pointerX - l.x) * Math.min(1, d * 2.2)
    l.y += (rig.pointerY - l.y) * Math.min(1, d * 2.2)
    const lookYaw = -l.x * LOOK.yaw * l.w
    const lookPitch = -l.y * LOOK.pitch * l.w
    // Lean sideways a little with the turn: near things shift against far ones (parallax).
    const lean = l.x * LOOK.lean * l.w

    camera.position.set(
      rig.camX + Math.cos(rig.yaw) * lean + Math.sin(t * 0.6) * 0.03 * moving + (Math.random() - 0.5) * shake,
      rig.camY + (Math.random() - 0.5) * shake,
      rig.camZ - Math.sin(rig.yaw) * lean,
    )
    camera.rotation.set(
      rig.pitch + lookPitch,
      rig.yaw + lookYaw,
      Math.sin(t * 2.3) * 0.012 * k + Math.sin(t * 0.5) * 0.004 * moving,
      'YXZ',
    )

    const cam = camera as THREE.PerspectiveCamera
    // Ease the wider walking lens in and out so stepping up to a screen never jumps.
    const phase = useWrap.getState().phase
    widen.current += ((WIDEN[phase] ?? 0) - widen.current) * Math.min(1, d * 3)
    const fov = rig.fov + (walkFov(rig.fov, size.width / size.height) - rig.fov) * widen.current
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix() }
  })

  return null
}
