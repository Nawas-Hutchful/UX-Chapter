import * as THREE from 'three'
import { content, type Screen } from '../content'

/** World layout. z = 0 is the wall the door sits in; the dark room is +z, the hall is −z. */
export const DOOR = { width: 1.2, height: 2.78, thickness: 0.055, gap: 0.008 }
export const CASING = { width: 0.12, depth: 0.04 }

/**
 * The exhibition hall behind the door (inspiration: the dark gallery with the wood-clad
 * curved ceiling). x runs −7…7, z 0…−15, ceiling at 5 m.
 */
export const HALL = { minX: -7, maxX: 7, depth: 15, height: 5 }

/** The golden alcove in the left wall, with the memory-lab counter inside it. */
export const ALCOVE = { wallX: -4.6, z0: -3.6, z1: -11.6, height: 3.2, depth: 2.0, radius: 1.3 }
/** The raised platform in front of the alcove. */
export const PLATFORM_Y = 0.2
/** The counter's center line (on the platform), curving out of the alcove at its front end. */
export const COUNTER_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-3.7, 0, -4.1),
  new THREE.Vector3(-4.75, 0, -5.4),
  new THREE.Vector3(-5.15, 0, -7.2),
  new THREE.Vector3(-5.25, 0, -9.2),
  new THREE.Vector3(-5.25, 0, -11.0),
])
export const COUNTER = { height: 0.95, depth: 0.6 }
/** Where the first and last tablets sit along COUNTER_PATH (0–1); the rest are spaced evenly between. */
export const TABLET_U = { first: 0.08, last: 0.94 }
export const TABLET = { w: 0.42, h: 0.3, tilt: 0.28, stand: 0.16 }

/** The big white screen on the right wall, above a gold-framed table. */
export const DISPLAY = { x: HALL.maxX - 0.06, y: 2.5, z: -10, w: 4.2, h: 2.3 }
/** The exit: an opening in the back wall. */
export const EXIT = { x: -0.4, w: 1.6, h: 2.7 }

export const CAMERA = {
  fov: 40,
  /** Where the intro starts: deep in the hall, by the exit. */
  startZ: -12.5,
  /**
   * The hero framing: the door fills 54% of the viewport height and sits centered in the
   * lower part of the screen (its middle at 59vh), leaving room for the title above it.
   * Visible height at distance d is 2·d·tan(fov/2) ≈ 0.728·d, so d = 2.78 / (0.54 · 0.728).
   * The camera looks level from 0.09 · 0.728 · d above the door's middle.
   * Keep in step with --door-h and --door-cy in styles.css.
   */
  restZ: 7.07,
  y: 1.85,
}

export const WALK = { y: 1.66, fov: 52 }

/**
 * Crop of the door leaf inside docs/inspiration/01-carved-wood-door.webp (1024 × 1536).
 * A placeholder face for the door until milestone 2 builds the carved PBR door.
 */
export const DOOR_IMAGE = { w: 1024, h: 1536, leaf: { x0: 218, x1: 808, y0: 78, y1: 1442 }, casing: { x0: 152, x1: 218, y0: 12 } }

// ── The walk ────────────────────────────────────────────────────────────────
/**
 * Scroll walks this path: in through the door, over to the memory lab, past the exit at the
 * back, and round to the white screen. `yaw` is where you look at each point
 * (0 = straight ahead into the hall, +π/2 = the left wall, −π/2 = the right wall).
 */
const KEYS = [
  { p: [0, -1.7], yaw: 0 },
  { p: [-1.6, -4.4], yaw: 0.62 },
  { p: [-2.25, -7.4], yaw: 1.15 },
  { p: [-1.5, -9.9], yaw: 0.32 },
  { p: [-0.3, -10.7], yaw: 0.05 },
  { p: [1.7, -9.8], yaw: -1.05 },
  { p: [2.8, -9.95], yaw: -1.47 },
]
const WALK_CURVE = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(k.p[0], 0, k.p[1])), false, 'centripetal')
/** Each key's position along the path, as a 0–1 fraction of its length. */
const KEY_U = (() => {
  const samples = 600
  const pts = Array.from({ length: samples + 1 }, (_, i) => WALK_CURVE.getPointAt(i / samples))
  return KEYS.map((k) => {
    let best = 0
    let bestD = Infinity
    pts.forEach((pt, i) => {
      const d = (pt.x - k.p[0]) ** 2 + (pt.z - k.p[1]) ** 2
      if (d < bestD) { bestD = d; best = i / samples }
    })
    return best
  })
})()
export const WALK_LENGTH = WALK_CURVE.getLength()
/** Where the "Use the exit" button shows, as a stretch of the walk (around the 5th key). */
export const EXIT_ZONE = [KEY_U[3] + 0.03, KEY_U[5] - 0.02] as const
/** Stops for reduced motion: walk key to key instead of gliding. */
export const WALK_STOPS = KEY_U

const smooth = (t: number) => t * t * (3 - 2 * t)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
const v = new THREE.Vector3()
const focus = new THREE.Vector3()

/**
 * Narrow screens: along the counter, turn to follow the row of tablets so each one passes
 * through the middle of the view, first to last. A landscape lens sees ±40° and takes them
 * in from the path; a phone sees about ±20°, which would leave the first tablets off to the side.
 * COUNTER_FOLLOW is the stretch of the walk it covers (the first tablet centered at `from`,
 * the last at `to`), with `ease` of walk to turn toward the counter and back.
 */
const COUNTER_FOLLOW = { from: 0.12, to: 0.47, ease: 0.08 }
/** How much of that turn applies at a given aspect: none at 16:10 and wider, all of it when portrait. */
const followWeight = (aspect: number) => clamp01((1.6 - aspect) / 0.6)

/** Camera pose at walk position u (0–1), for a viewport of the given aspect (width / height). */
export function walkPose(u: number, aspect = 16 / 9) {
  const t = clamp01(u)
  WALK_CURVE.getPointAt(t, v)
  let i = 0
  while (i < KEY_U.length - 2 && t > KEY_U[i + 1]) i++
  const span = Math.max(1e-6, KEY_U[i + 1] - KEY_U[i])
  const f = smooth(clamp01((t - KEY_U[i]) / span))
  let yaw = KEYS[i].yaw + (KEYS[i + 1].yaw - KEYS[i].yaw) * f

  const fw = followWeight(aspect)
  if (fw > 0) {
    const { from, to, ease } = COUNTER_FOLLOW
    const w = fw * smooth(clamp01((t - (from - ease)) / ease)) * smooth(clamp01((to + ease - t) / ease))
    if (w > 0) {
      const s = clamp01((t - from) / (to - from))
      COUNTER_PATH.getPointAt(TABLET_U.first + s * (TABLET_U.last - TABLET_U.first), focus)
      const toward = Math.atan2(-(focus.x - v.x), -(focus.z - v.z))
      yaw += (toward - yaw) * w
    }
  }
  return { camX: v.x, camY: WALK.y, camZ: v.z, yaw, pitch: 0, fov: WALK.fov }
}

// ── Things you can step up to ───────────────────────────────────────────────
export interface Target {
  index: number
  kind: 'screen' | 'display'
  screen?: Screen
  /** Center of the screen, and the direction its face points (horizontal). */
  pos: THREE.Vector3
  normal: THREE.Vector3
  /** How far to stand back, and the lens to use, so it fills the view nicely. */
  distance: number
  fov: number
  /** How wide the view must be to show it whole (the screen plus a little room). */
  width: number
}

/** The tablets (one per screen in the content file), spread along the counter, each facing the room. */
const SCREEN_TARGETS: Target[] = content.screens.map((screen, index) => {
  const u = TABLET_U.first + (index / Math.max(1, content.screens.length - 1)) * (TABLET_U.last - TABLET_U.first)
  const p = COUNTER_PATH.getPointAt(u)
  const t = COUNTER_PATH.getTangentAt(u)
  // The horizontal normal that points out of the alcove, toward the room (+x side).
  const n = new THREE.Vector3(t.z, 0, -t.x)
  if (n.x < 0) n.negate()
  n.normalize()
  const pos = p.clone().add(n.clone().multiplyScalar(0.05))
  pos.y = PLATFORM_Y + COUNTER.height + TABLET.stand + TABLET.h / 2
  return { index, kind: 'screen' as const, screen, pos, normal: n, distance: 1.3, fov: 40, width: TABLET.w * 1.3 }
})

export const TARGETS: Target[] = [
  ...SCREEN_TARGETS,
  {
    index: SCREEN_TARGETS.length,
    kind: 'display',
    pos: new THREE.Vector3(DISPLAY.x, DISPLAY.y, DISPLAY.z),
    normal: new THREE.Vector3(-1, 0, 0),
    distance: 5.2,
    fov: 52,
    width: DISPLAY.w * 1.08,
  },
]
export const DISPLAY_INDEX = SCREEN_TARGETS.length

/** The furthest you can step back from the wall screen and stay in the room. */
const MAX_DISTANCE = 10

/**
 * Camera pose for standing in front of a target, for a viewport of the given aspect
 * (width / height). On tall screens (phones) the view is narrow, so step back until the
 * target fits side to side, and lift it into the upper part of the view, clear of the
 * controls at the bottom of the screen.
 */
export function facingPose(target: Target, aspect = 16 / 9) {
  const halfV = Math.tan(THREE.MathUtils.degToRad(target.fov / 2))
  const fit = target.width / 2 / (halfV * aspect)
  const distance = Math.min(MAX_DISTANCE, Math.max(target.distance, fit))
  const cam = target.pos.clone().add(target.normal.clone().multiplyScalar(distance))
  // Eye height: standing on the platform for the tablets, on the floor for the wall screen.
  cam.y = target.kind === 'screen' ? PLATFORM_Y + 1.5 : WALK.y
  const yaw = Math.atan2(target.normal.x, target.normal.z)
  // Portrait: aim a little low so the target sits well above center.
  const lift = aspect < 1 ? Math.atan(halfV * 0.3) : 0
  const pitch = Math.atan2(target.pos.y - cam.y, distance) - lift
  return { camX: cam.x, camY: cam.y, camZ: cam.z, yaw, pitch, fov: target.fov }
}

/**
 * The target to highlight in the nav at walk position u: the closest one, or on narrow
 * screens while the view follows the counter, the tablet in the middle of the view.
 */
export function nearestTarget(u: number, aspect = 16 / 9) {
  const { from, to, ease } = COUNTER_FOLLOW
  if (followWeight(aspect) >= 0.5 && u >= from - ease / 2 && u <= to + ease / 2) {
    return Math.round(clamp01((u - from) / (to - from)) * (SCREEN_TARGETS.length - 1))
  }
  const p = walkPose(u, aspect)
  let best = -1
  let bestD = Infinity
  for (const t of TARGETS) {
    const d = Math.hypot(t.pos.x - p.camX, t.pos.z - p.camZ)
    if (d < bestD) { bestD = d; best = t.index }
  }
  return bestD < 4.5 ? best : -1
}

/** Intro memory frame i of n sits at this z (January nearest the door). */
export const introFrameZ = (i: number, n: number) => -2.2 - (i / Math.max(1, n - 1)) * 9.6

/** For each target, the walk position nearest to where you stand to look at it (so "Back" lands close by). */
export const TARGET_WALK_U = TARGETS.map((t) => {
  const f = facingPose(t)
  let best = 0
  let bestD = Infinity
  for (let i = 0; i <= 300; i++) {
    const p = walkPose(i / 300)
    const d = Math.hypot(p.camX - f.camX, p.camZ - f.camZ)
    if (d < bestD) { bestD = d; best = i / 300 }
  }
  return best
})

/**
 * Where "Back" returns to on the walk for a target: close by, or on narrow screens for a
 * tablet, the spot where the view following the counter has that tablet in the middle.
 */
export function targetWalkU(index: number, aspect = 16 / 9) {
  if (followWeight(aspect) >= 0.5 && index < SCREEN_TARGETS.length) {
    const { from, to } = COUNTER_FOLLOW
    return from + (index / Math.max(1, SCREEN_TARGETS.length - 1)) * (to - from)
  }
  return TARGET_WALK_U[index]
}

/** Where "Use the exit" walks you: up to the opening, then through it. */
export const EXIT_POSES = {
  approach: { camX: EXIT.x, camY: WALK.y, camZ: -13.6, yaw: 0, pitch: 0, fov: WALK.fov },
  through: { camZ: -HALL.depth - 2.2 },
}
