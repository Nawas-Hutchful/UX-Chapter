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

// ── Walking around ──────────────────────────────────────────────────────────
// Positions are (x, z) on the floor. Yaw 0 looks into the hall (−z), +π/2 the left wall,
// −π/2 the right wall.

/** Where you stand once through the door, looking into the hall. */
export const ENTRY_POSE = { camX: 0, camY: WALK.y, camZ: -1.7, yaw: 0, pitch: 0, fov: WALK.fov }

/** Walking: top speed (m/s), how far you keep from walls and furniture, and the furthest you can look up or down. */
export const MOVE = { speed: 2.2, radius: 0.3, maxPitch: 1.1 }

/** The front edge of the raised platform in front of the memory lab (it curves out into the room). */
export const PLATFORM_EDGE: [number, number][] = [[-4.85, -2.4], [-3.1, -3.8], [-2.75, -7.6], [-3.05, -11.2], [-4.85, -12.8]]
const PLATFORM_LINE = new THREE.CatmullRomCurve3(PLATFORM_EDGE.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(80)

/** Whether a floor point is up on the platform (left of its front edge). */
export function onPlatform(x: number, z: number) {
  for (let i = 0; i < PLATFORM_LINE.length - 1; i++) {
    const a = PLATFORM_LINE[i]
    const b = PLATFORM_LINE[i + 1]
    if ((z <= a.z && z >= b.z) || (z >= a.z && z <= b.z)) {
      const t = (z - a.z) / (b.z - a.z || 1e-6)
      return x < a.x + (b.x - a.x) * t
    }
  }
  return false
}

/** The lounge in the middle of the room: tub chairs and side tables. */
export const LOUNGE = {
  chairs: [
    { x: 0.55, z: -5.9, yaw: 2.5 },
    { x: 2.45, z: -5.6, yaw: -2.6 },
    { x: 1.15, z: -7.9, yaw: 0.55 },
    { x: 3.05, z: -7.5, yaw: -0.85 },
  ],
  tables: [
    { x: 1.65, z: -6.7, r: 0.34, h: 0.46 },
    { x: 0.2, z: -7.1, r: 0.22, h: 0.42 },
    { x: 3.4, z: -6.4, r: 0.22, h: 0.42 },
  ],
}
/**
 * The crew in the lounge, built with Zuri (zuri.brightkumedzro.com): three sit in the tub chairs and a host
 * stands by the wall screen. Each seated model's origin is its hip joint; the host's is between the feet.
 */
export const CREW = {
  seated: [
    { model: 'guest-a', chair: 3 },
    { model: 'guest-b', chair: 2 },
    { model: 'guest-c', chair: 0 },
  ],
  host: { model: 'host', x: 5.45, z: -8.0, yaw: -1.05 },
  /** Where the hips sit in a chair, from its center toward its back (m). */
  hipBack: 0.06,
  /** Who says hello when you come in (an index into seated). */
  greeter: 1,
}

/** The gold-framed table under the wall screen. */
export const DISPLAY_TABLE = { x: HALL.maxX - 0.75, w: 0.72, d: 3.72 }

/** Where the doorways are in the front wall (the door you came in by) and the back wall (the exit). */
const FRONT_Z = 0
const BACK_Z = -HALL.depth - 0.2
const DOOR_HALF = DOOR.width / 2 + 0.05
const EXIT_X0 = EXIT.x - EXIT.w / 2
const EXIT_X1 = EXIT.x + EXIT.w / 2
/** Stepping past these lines takes you out: back through the door, or on through the exit. */
export const LEAVE = { door: { z: FRONT_Z - 0.15, half: DOOR_HALF }, exit: { z: BACK_Z + 0.12, x0: EXIT_X0, x1: EXIT_X1 } }

type Seg = { ax: number; az: number; bx: number; bz: number; r: number }
type Circle = { x: number; z: number; r: number }
const seg = (ax: number, az: number, bx: number, bz: number, r = 0): Seg => ({ ax, az, bx, bz, r })

/** Walls (with gaps for the two doorways), the memory-lab counter, the display table and the lounge. */
const WALLS: Seg[] = (() => {
  const left = ALCOVE.wallX
  const back = ALCOVE.wallX - 0.25 - ALCOVE.depth
  const counter = COUNTER_PATH.getPoints(24)
  return [
    // Front wall either side of the door.
    seg(left, FRONT_Z, -DOOR_HALF, FRONT_Z), seg(DOOR_HALF, FRONT_Z, HALL.maxX, FRONT_Z),
    // Back wall either side of the exit, and the exit passage beyond it.
    seg(left, BACK_Z, EXIT_X0, BACK_Z), seg(EXIT_X1, BACK_Z, HALL.maxX, BACK_Z),
    seg(EXIT_X0, BACK_Z, EXIT_X0, BACK_Z - 3), seg(EXIT_X1, BACK_Z, EXIT_X1, BACK_Z - 3),
    // The doorway the door hangs in, out to the dark room.
    seg(-DOOR_HALF, FRONT_Z, -DOOR_HALF, FRONT_Z + 0.4), seg(DOOR_HALF, FRONT_Z, DOOR_HALF, FRONT_Z + 0.4),
    // Right wall.
    seg(HALL.maxX, FRONT_Z, HALL.maxX, BACK_Z),
    // Left wall, around the alcove.
    seg(left, FRONT_Z, left, ALCOVE.z0), seg(left, ALCOVE.z0, back, ALCOVE.z0), seg(back, ALCOVE.z0, back, ALCOVE.z1),
    seg(back, ALCOVE.z1, left, ALCOVE.z1), seg(left, ALCOVE.z1, left, BACK_Z),
    // The counter, as thick as it is deep, plus a little room so you stop in front of the tablets, not over them.
    ...counter.slice(1).map((p, i) => seg(counter[i].x, counter[i].z, p.x, p.z, COUNTER.depth / 2 + 0.25)),
    // The display table.
    seg(DISPLAY_TABLE.x, DISPLAY.z - DISPLAY_TABLE.d / 2, DISPLAY_TABLE.x, DISPLAY.z + DISPLAY_TABLE.d / 2, DISPLAY_TABLE.w / 2),
  ]
})()
const FURNITURE: Circle[] = [
  ...LOUNGE.chairs.map((c) => ({ x: c.x, z: c.z, r: 0.42 })),
  ...LOUNGE.tables.map((t) => ({ x: t.x, z: t.z, r: t.r + 0.04 })),
  { x: CREW.host.x, z: CREW.host.z, r: 0.3 },
]

/** Push a floor point (in place) out of anything it overlaps, keeping MOVE.radius clear. */
export function collide(p: { x: number; z: number }, radius = MOVE.radius) {
  for (let pass = 0; pass < 3; pass++) {
    for (const s of WALLS) {
      const dx = s.bx - s.ax
      const dz = s.bz - s.az
      const t = Math.min(1, Math.max(0, ((p.x - s.ax) * dx + (p.z - s.az) * dz) / (dx * dx + dz * dz || 1e-9)))
      pushOut(p, s.ax + dx * t, s.az + dz * t, radius + s.r)
    }
    for (const c of FURNITURE) pushOut(p, c.x, c.z, radius + c.r)
  }
  return p
}

function pushOut(p: { x: number; z: number }, cx: number, cz: number, min: number) {
  const dx = p.x - cx
  const dz = p.z - cz
  const d = Math.hypot(dx, dz)
  if (d >= min) return
  if (d < 1e-6) { p.x += min; return }
  p.x = cx + (dx / d) * min
  p.z = cz + (dz / d) * min
}

/** The angle equal to `to` (mod 2π) closest to `from`, so a turn never goes the long way round. */
export function nearAngle(from: number, to: number) {
  return from + Math.atan2(Math.sin(to - from), Math.cos(to - from))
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

/** Where a tablet sits along COUNTER_PATH (0–1). */
const tabletU = (index: number) => TABLET_U.first + (index / Math.max(1, content.screens.length - 1)) * (TABLET_U.last - TABLET_U.first)

/** The point on the counter at u, and the horizontal direction pointing out of the alcove into the room. */
function counterFrame(u: number) {
  const p = COUNTER_PATH.getPointAt(u)
  const t = COUNTER_PATH.getTangentAt(u)
  const n = new THREE.Vector3(t.z, 0, -t.x)
  if (n.x < 0) n.negate()
  return { p, n: n.normalize(), t }
}

/** The tablets (one per screen in the content file), spread along the counter, each facing the room. */
const SCREEN_TARGETS: Target[] = content.screens.map((screen, index) => {
  const { p, n } = counterFrame(tabletU(index))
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

/** Eye height in front of a target: standing on the platform for the tablets, on the floor for the wall screen. */
const eyeY = (target: Target) => (target.kind === 'screen' ? PLATFORM_Y + 1.5 : WALK.y)

/**
 * How far to stand from a target for a viewport of the given aspect (width / height): on
 * tall screens (phones) the view is narrow, so step back until it fits side to side.
 */
export function facingDistance(target: Target, aspect = 16 / 9) {
  const halfV = Math.tan(THREE.MathUtils.degToRad(target.fov / 2))
  const fit = target.width / 2 / (halfV * aspect)
  return Math.min(MAX_DISTANCE, Math.max(target.distance, fit))
}

/** The pitch that aims at a target from `distance` away; portrait screens aim a little low so it sits above the controls. */
function facingPitch(target: Target, distance: number, aspect: number) {
  const halfV = Math.tan(THREE.MathUtils.degToRad(target.fov / 2))
  const lift = aspect < 1 ? Math.atan(halfV * 0.3) : 0
  return Math.atan2(target.pos.y - eyeY(target), distance) - lift
}

/** Camera pose for standing in front of a target. */
export function facingPose(target: Target, aspect = 16 / 9) {
  const distance = facingDistance(target, aspect)
  const cam = target.pos.clone().add(target.normal.clone().multiplyScalar(distance))
  const yaw = Math.atan2(target.normal.x, target.normal.z)
  return { camX: cam.x, camY: eyeY(target), camZ: cam.z, yaw, pitch: facingPitch(target, distance, aspect), fov: target.fov }
}

/**
 * Standing at the shelf (or the wall screen), you move along a rail in front of it: `s` is
 * where along it you are, `distance` how far back you stand. The tablets' rail follows the
 * counter; the wall screen's runs along the wall.
 */
export interface Rail {
  /** The range of s, and the s of each target on this rail. */
  min: number
  max: number
  /** Metres of rail per unit of s, so moving feels the same speed everywhere. */
  length: number
  distance: { min: number; max: number }
  /** Camera pose at (s, distance), plus the rail direction there (for moving left and right). */
  pose: (s: number, distance: number, aspect: number) => { camX: number; camY: number; camZ: number; yaw: number; pitch: number; fov: number; tx: number; tz: number }
  /** The target nearest to s, and the s a target sits at. */
  nearest: (s: number) => number
  sOf: (index: number) => number
}

const SHELF_RAIL: Rail = {
  min: tabletU(0) - 0.03,
  max: tabletU(SCREEN_TARGETS.length - 1) + 0.03,
  length: COUNTER_PATH.getLength(),
  distance: { min: 0.8, max: 3 },
  pose: (s, distance, aspect) => {
    const { p, n, t } = counterFrame(s)
    const target = SCREEN_TARGETS[0]
    const cam = p.add(n.clone().multiplyScalar(0.05 + distance))
    return {
      camX: cam.x, camY: eyeY(target), camZ: cam.z,
      yaw: Math.atan2(n.x, n.z), pitch: facingPitch(target, distance, aspect), fov: target.fov,
      tx: t.x, tz: t.z,
    }
  },
  nearest: (s) => {
    const k = (s - TABLET_U.first) / (TABLET_U.last - TABLET_U.first)
    return Math.min(SCREEN_TARGETS.length - 1, Math.max(0, Math.round(k * (SCREEN_TARGETS.length - 1))))
  },
  sOf: tabletU,
}

const DISPLAY_RAIL: Rail = {
  min: DISPLAY.z - 1.8,
  max: DISPLAY.z + 1.8,
  length: 1,
  distance: { min: 2.6, max: MAX_DISTANCE },
  pose: (s, distance, aspect) => {
    const target = TARGETS[DISPLAY_INDEX]
    return {
      camX: DISPLAY.x - distance, camY: eyeY(target), camZ: s,
      yaw: -Math.PI / 2, pitch: facingPitch(target, distance, aspect), fov: target.fov,
      tx: 0, tz: 1,
    }
  },
  nearest: () => DISPLAY_INDEX,
  sOf: () => DISPLAY.z,
}

export const railFor = (index: number) => (index === DISPLAY_INDEX ? DISPLAY_RAIL : SHELF_RAIL)

/** The target to highlight in the nav while walking: the closest one within a few metres, or −1. */
export function nearestTarget(x: number, z: number) {
  let best = -1
  let bestD = Infinity
  for (const t of TARGETS) {
    const d = Math.hypot(t.pos.x - x, t.pos.z - z)
    if (d < bestD) { bestD = d; best = t.index }
  }
  return bestD < 4.5 ? best : -1
}

/** Intro memory frame i of n sits at this z (January nearest the door). */
export const introFrameZ = (i: number, n: number) => -2.2 - (i / Math.max(1, n - 1)) * 9.6

/** Walking out through the exit: on along the passage beyond it, while the screen fades to black. */
export const EXIT_THROUGH = { camX: EXIT.x, camZ: -HALL.depth - 2.2, yaw: 0, pitch: 0 }
