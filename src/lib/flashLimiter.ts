/**
 * WCAG 2.3.1: never more than 3 flashes in any one-second window.
 * A minimum gap of 340 ms guarantees that (four flashes would need ≥ 1020 ms).
 */
export const MIN_FLASH_GAP_MS = 340

export class FlashLimiter {
  private last = -Infinity
  constructor(private readonly minGapMs = MIN_FLASH_GAP_MS) {}

  /** Returns true (and records the flash) if a flash may start at `nowMs`. */
  tryFlash(nowMs: number): boolean {
    if (nowMs - this.last < this.minGapMs) return false
    this.last = nowMs
    return true
  }

  reset() { this.last = -Infinity }
}
