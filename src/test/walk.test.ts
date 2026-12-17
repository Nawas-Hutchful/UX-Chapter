import { describe, expect, it } from 'vitest'
import { COUNTER_PATH, ENTRY_POSE, HALL, LOUNGE, MOVE, TARGETS, collide, nearAngle, onPlatform, railFor } from '../scene/layout'

describe('walking around the hall', () => {
  it('starts somewhere you are free to stand', () => {
    const p = collide({ x: ENTRY_POSE.camX, z: ENTRY_POSE.camZ })
    expect(p.x).toBeCloseTo(ENTRY_POSE.camX)
    expect(p.z).toBeCloseTo(ENTRY_POSE.camZ)
  })

  it('keeps you inside the walls', () => {
    // One step (well under the clearance) into the right wall.
    const p = collide({ x: HALL.maxX - 0.1, z: -6 })
    expect(p.x).toBeLessThanOrEqual(HALL.maxX - MOVE.radius + 1e-6)
  })

  it('stops you in front of the counter, not on it', () => {
    const c = COUNTER_PATH.getPointAt(0.5)
    const p = collide({ x: c.x, z: c.z })
    expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(0.5)
  })

  it('walks you round the lounge chairs', () => {
    const chair = LOUNGE.chairs[0]
    const p = collide({ x: chair.x, z: chair.z + 0.1 })
    expect(Math.hypot(p.x - chair.x, p.z - chair.z)).toBeGreaterThanOrEqual(0.7)
  })

  it('knows where the raised platform is', () => {
    expect(onPlatform(-4, -7)).toBe(true)
    expect(onPlatform(0, -7)).toBe(false)
  })

  it('turns the short way round', () => {
    expect(nearAngle(0, 2 * Math.PI - 0.1)).toBeCloseTo(-0.1)
    expect(nearAngle(10, 0)).toBeCloseTo(4 * Math.PI)
  })

  it('puts every screen on a rail, at the screen itself', () => {
    for (const t of TARGETS) {
      const rail = railFor(t.index)
      expect(rail.nearest(rail.sOf(t.index))).toBe(t.index)
    }
  })
})
