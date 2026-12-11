import { CAMERA } from './layout'

/**
 * Values the GSAP timelines animate and the scene reads every frame.
 * Kept outside React so tweens never trigger re-renders.
 */
export const rig = {
  camX: 0,
  camY: CAMERA.y,
  camZ: CAMERA.restZ,
  /** Turn around the vertical axis: 0 looks into the hall (−z), +π/2 faces the left wall. */
  yaw: 0,
  pitch: 0,
  fov: CAMERA.fov,
  /** How far along the walk through the hall you are (0–1), and where scrolling wants you. */
  walk: 0,
  walkTarget: 0,
  /** 0 = closed, negative = swung into the hallway (hinge on the right). */
  doorAngle: 0,
  /** Light leaking from behind the door as it slams, 0–1. */
  glow: 0,
  /** Hallway light pouring out into the dark room as the door opens, 0–1. */
  flood: 0,
  /** Speed of the camera (world units / s). */
  speed: 0,
  /** Camera shake on the slam, decays to 0. */
  shake: 0,
  /** 1 while the rewind plays: enables streaks and chromatic aberration. */
  introFx: 0,
  /** Whether memory frames may flash right now. */
  flashing: false,
  /** Pointer position, −1…1 from the screen center: the hallway look-around follows it. */
  pointerX: 0,
  pointerY: 0,
  /** Screen under the pointer, or −1. */
  hoverTarget: -1,
}

export type Rig = typeof rig
