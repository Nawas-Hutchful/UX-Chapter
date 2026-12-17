import { content, screenNumber } from '../content'

/** The big white wall screen: "2026 at a glance", every screen's moment in a 3 × 3 grid. */
export function drawYearDisplay() {
  const W = 2048
  const H = 1124
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const UI = '"Space Grotesk", system-ui, sans-serif'
  g.fillStyle = '#f7f6f3'
  g.fillRect(0, 0, W, H)

  g.fillStyle = '#121212'
  g.font = `600 26px ${UI}`
  g.fillText(content.chapterName.toUpperCase() + ' · ' + content.year, 96, 100)
  g.font = '700 92px Cinzel, Georgia, serif'
  g.fillText(content.display.title, 96, 200)
  g.font = `400 34px ${UI}`
  g.fillStyle = '#5b5751'
  g.fillText(content.display.subtitle, 96, 256)

  const cols = 3
  const cw = (W - 192) / cols
  const rh = 250
  content.screens.forEach((s, i) => {
    const x = 96 + (i % cols) * cw
    const y = 330 + Math.floor(i / cols) * rh
    g.fillStyle = s.color
    g.fillRect(x, y, 56, 8)
    g.font = `700 64px ${UI}`
    g.fillText(screenNumber(i), x, y + 82)
    g.fillStyle = '#121212'
    g.font = `600 36px ${UI}`
    let title = s.title
    while (g.measureText(title).width > cw - 48 && title.length > 4) title = title.slice(0, -2)
    g.fillText(title === s.title ? title : `${title.trimEnd()}…`, x, y + 134)
    g.fillStyle = '#7a756e'
    g.font = `500 24px ${UI}`
    g.fillText(s.kicker.toUpperCase(), x, y + 176)
  })
  return c
}
