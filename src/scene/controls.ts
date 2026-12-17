/**
 * What the visitor is asking for right now, written by the input handlers (keys, mouse,
 * touch stick) and read every frame by the journey director. Kept outside React, like the rig.
 */
export const controls = {
  /** Movement keys held down, by KeyboardEvent.code. */
  keys: new Set<string>(),
  /** The on-screen stick on touch screens: x right, y forward, each −1…1. */
  stickX: 0,
  stickY: 0,
  /** Look movement since the last frame, in radians (turning right and looking down are positive). */
  lookX: 0,
  lookY: 0,
  /** Wheel steps since the last frame, in metres to walk (forward is positive). */
  wheel: 0,
}

const FORWARD = ['KeyW', 'ArrowUp']
const BACK = ['KeyS', 'ArrowDown']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
export const MOVE_KEYS = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT])

const held = (codes: string[]) => codes.some((c) => controls.keys.has(c))

/** The movement asked for: x to the right, y forward, clamped to a unit circle. */
export function moveIntent() {
  let x = (held(RIGHT) ? 1 : 0) - (held(LEFT) ? 1 : 0) + controls.stickX
  let y = (held(FORWARD) ? 1 : 0) - (held(BACK) ? 1 : 0) + controls.stickY
  const len = Math.hypot(x, y)
  if (len > 1) { x /= len; y /= len }
  return { x, y }
}

/** Take the look movement gathered since the last frame. */
export function takeLook() {
  const look = { x: controls.lookX, y: controls.lookY }
  controls.lookX = 0
  controls.lookY = 0
  return look
}

/** Let go of everything (the window lost focus, or a tween took over the camera). */
export function releaseControls() {
  controls.keys.clear()
  controls.stickX = 0
  controls.stickY = 0
  controls.lookX = 0
  controls.lookY = 0
  controls.wheel = 0
}
