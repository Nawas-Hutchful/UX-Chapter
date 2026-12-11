import { describe, expect, it } from 'vitest'
import { FlashLimiter, MIN_FLASH_GAP_MS } from '../lib/flashLimiter'

describe('FlashLimiter (WCAG 2.3.1)', () => {
  it('never allows more than 3 flashes in any 1 s window, even when asked every frame', () => {
    const limiter = new FlashLimiter()
    const flashes: number[] = []
    for (let t = 0; t <= 6000; t += 1000 / 120) if (limiter.tryFlash(t)) flashes.push(t)
    for (const start of flashes) {
      expect(flashes.filter((t) => t >= start && t < start + 1000).length).toBeLessThanOrEqual(3)
    }
    expect(flashes.length).toBeGreaterThan(10)
  })

  it('enforces the minimum gap and resets', () => {
    const l = new FlashLimiter()
    expect(l.tryFlash(0)).toBe(true)
    expect(l.tryFlash(MIN_FLASH_GAP_MS - 1)).toBe(false)
    expect(l.tryFlash(MIN_FLASH_GAP_MS)).toBe(true)
    l.reset()
    expect(l.tryFlash(MIN_FLASH_GAP_MS + 1)).toBe(true)
  })
})
