import { content } from '../content'

const fmt = new Intl.NumberFormat('en')

/** The big white wall screen: "2026 at a glance", with every memory's number in a grid. */
export function drawYearDisplay() {
  const W = 2048
  const H = 1124
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = '#f7f6f3'
  g.fillRect(0, 0, W, H)

  g.fillStyle = '#121212'
  g.font = '600 26px "Space Grotesk", system-ui, sans-serif'
  g.fillText(content.chapterName.toUpperCase() + ' · ' + content.year, 96, 110)
  g.font = '700 96px Cinzel, Georgia, serif'
  g.fillText(content.display.title, 96, 220)
  g.font = '400 34px "Space Grotesk", system-ui, sans-serif'
  g.fillStyle = '#5b5751'
  g.fillText(content.display.subtitle, 96, 280)

  const cols = 4
  const cw = (W - 192) / cols
  content.screens.forEach((s, i) => {
    const x = 96 + (i % cols) * cw
    const y = 380 + Math.floor(i / cols) * 330
    g.fillStyle = s.color
    g.fillRect(x, y, 56, 8)
    g.fillStyle = '#121212'
    g.font = '600 120px "Space Grotesk", system-ui, sans-serif'
    g.fillText(fmt.format(s.stat.value) + s.stat.suffix, x, y + 140)
    g.font = '500 30px "Space Grotesk", system-ui, sans-serif'
    g.fillText(s.stat.label, x, y + 196)
    g.fillStyle = '#7a756e'
    g.font = '500 24px "Space Grotesk", system-ui, sans-serif'
    g.fillText(`${s.month} · ${s.theme}`.toUpperCase(), x, y + 236)
  })
  return c
}
