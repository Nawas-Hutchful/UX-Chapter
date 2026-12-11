import { describe, expect, it } from 'vitest'
import { content } from '../content'

describe('wrap-2026.json', () => {
  it('has 12 stations in month order with colors and stats', () => {
    expect(content.stations.map((s) => s.month)).toEqual(['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'])
    for (const s of content.stations) {
      expect(s.color).toMatch(/^#[0-9A-F]{6}$/i)
      expect(typeof s.stat.value).toBe('number')
    }
  })

  it('has 8 memory-lab screens, each with a stat and alt text', () => {
    expect(content.screens).toHaveLength(8)
    for (const sc of content.screens) {
      expect(sc.color).toMatch(/^#[0-9A-F]{6}$/i)
      expect(sc.alt.trim()).not.toBe('')
      expect(typeof sc.stat.value).toBe('number')
    }
  })

  it('gives every memory photo alt text', () => {
    for (const m of content.memories) expect(m.alt.trim()).not.toBe('')
  })
})
