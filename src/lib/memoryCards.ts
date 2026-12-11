/** Anything with a month, a theme and a color can be drawn as a card. */
export interface CardSubject { month: string; theme: string; color: string }

/**
 * Placeholder "memories" drawn from station content until the team approves real
 * photos for public/memories/ (SPEC.md section 7, open question 2).
 * Each card is a polaroid: a white border around a little scene in the station color.
 */
export type CardVariant = 'stickies' | 'frame' | 'board'
const VARIANTS: CardVariant[] = ['stickies', 'frame', 'board']

const W = 512
const H = 400

function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)
}

export function drawMemoryCard(station: CardSubject, index: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const rand = rng(index * 977 + station.month.charCodeAt(0))
  const variant = VARIANTS[index % VARIANTS.length]

  // Polaroid border
  g.fillStyle = '#F4EFE6'
  g.fillRect(0, 0, W, H)
  const ix = 22, iy = 22, iw = W - 44, ih = H - 96
  g.save()
  g.beginPath()
  g.rect(ix, iy, iw, ih)
  g.clip()

  const grad = g.createLinearGradient(ix, iy, ix + iw, iy + ih)
  grad.addColorStop(0, station.color)
  grad.addColorStop(1, '#1a1410')
  g.fillStyle = grad
  g.fillRect(ix, iy, iw, ih)

  if (variant === 'stickies') {
    const notes = ['#FFE66D', '#FF9F80', '#9BE7FF', '#C7F59B', '#F5B8FF']
    for (let i = 0; i < 9; i++) {
      const x = ix + 24 + (i % 3) * 140 + rand() * 30
      const y = iy + 18 + Math.floor(i / 3) * 92 + rand() * 12
      g.save()
      g.translate(x + 50, y + 38)
      g.rotate((rand() - 0.5) * 0.25)
      g.fillStyle = 'rgba(0,0,0,0.25)'
      g.fillRect(-46, -32, 100, 76)
      g.fillStyle = notes[Math.floor(rand() * notes.length)]
      g.fillRect(-50, -36, 100, 76)
      g.fillStyle = 'rgba(0,0,0,0.35)'
      for (let l = 0; l < 3; l++) g.fillRect(-38, -20 + l * 16, 50 + rand() * 25, 4)
      g.restore()
    }
  } else if (variant === 'frame') {
    g.fillStyle = 'rgba(255,255,255,0.92)'
    g.fillRect(ix + 40, iy + 28, iw - 80, ih - 56)
    g.fillStyle = station.color
    g.fillRect(ix + 40, iy + 28, iw - 80, 34)
    g.fillStyle = '#d9d2c8'
    for (let r = 0; r < 3; r++) {
      for (let k = 0; k < 3; k++) g.fillRect(ix + 60 + k * 128, iy + 82 + r * 62, 110, 46)
    }
    g.fillStyle = station.color
    g.beginPath()
    g.arc(ix + iw - 90, iy + ih - 70, 18, 0, Math.PI * 2)
    g.fill()
  } else {
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.font = '700 128px Cinzel, Georgia, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(station.month, ix + iw / 2, iy + ih / 2 - 10)
    g.font = '500 30px "Space Grotesk", system-ui, sans-serif'
    g.fillText(station.theme.toUpperCase(), ix + iw / 2, iy + ih / 2 + 74)
  }
  g.restore()

  // Caption, handwritten-ish
  g.fillStyle = '#3b2f25'
  g.font = '500 30px "Space Grotesk", system-ui, sans-serif'
  g.textAlign = 'left'
  g.textBaseline = 'middle'
  g.fillText(`${station.month} · ${station.theme}`, 30, H - 38)
  return c
}

export function memoryCardDataUrl(station: CardSubject, index: number) {
  return drawMemoryCard(station, index).toDataURL('image/webp', 0.85)
}
