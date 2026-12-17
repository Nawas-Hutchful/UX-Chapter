import { describe, expect, it } from 'vitest'
import { content } from '../content'

/** Every photo shipped in public/photos, as paths relative to public/. */
const shipped = new Set(Object.keys(import.meta.glob('/public/photos/**/*.{jpg,webp}')).map((f) => f.replace(/^\/public\//, '')))

describe('wrap-2026.json', () => {
  it('has 9 memory-lab screens, each with a title, story, color and alt text', () => {
    expect(content.screens).toHaveLength(9)
    expect(new Set(content.screens.map((s) => s.id)).size).toBe(9)
    for (const sc of content.screens) {
      expect(sc.color).toMatch(/^#[0-9A-F]{6}$/i)
      for (const text of [sc.tag, sc.kicker, sc.title, sc.body, sc.alt]) expect(text.trim()).not.toBe('')
      if (sc.stat) expect(typeof sc.stat.value).toBe('number')
    }
  })

  it('points every photo at a real file, with alt text', () => {
    const photos = content.screens.flatMap((s) => s.photos ?? [])
    expect(photos.length).toBeGreaterThan(0)
    for (const p of photos) {
      expect(p.alt.trim()).not.toBe('')
      expect(shipped.has(p.src)).toBe(true)
      expect(shipped.has(p.thumb)).toBe(true)
    }
  })

  it('points every backdrop at a real file, with alt text', () => {
    for (const s of content.screens) {
      if (!s.backdrop) continue
      expect(s.backdrop.alt.trim()).not.toBe('')
      expect(shipped.has(s.backdrop.src)).toBe(true)
    }
  })

  it('gives every memory photo alt text', () => {
    for (const m of content.memories) expect(m.alt.trim()).not.toBe('')
  })
})
