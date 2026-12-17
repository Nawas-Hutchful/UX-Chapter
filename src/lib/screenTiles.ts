import { screenNumber, type Screen } from '../content'

/**
 * What each memory-lab screen shows: a dark tile in the screen's color with its number,
 * a kicker and one big hero element (the stat, the quote, a photo, the list, or the title).
 * Drawn on a canvas so it works as a texture on the tablets and as an image in the HTML UI.
 */
export const TILE = { w: 640, h: 456 }

const UI = '"Space Grotesk", system-ui, sans-serif'
const CARVE = 'Cinzel, Georgia, serif'

/** Break `text` into lines that fit `maxW`, at most `maxLines` (the last one ends in "…"). */
function wrap(g: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const next = line ? `${line} ${w}` : w
    if (g.measureText(next).width <= maxW || !line) { line = next; continue }
    lines.push(line)
    line = w
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    let last = kept[maxLines - 1]
    while (last && g.measureText(`${last}…`).width > maxW) last = last.slice(0, -1)
    kept[maxLines - 1] = `${last.trimEnd()}…`
    return kept
  }
  return lines
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

/** Draw `img` to fill the box, cropping the overflow (CSS object-fit: cover); `ax` 0 keeps the left edge, 0.5 crops evenly. */
function drawCover(g: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number, ax = 0.5) {
  const scale = Math.max(w / img.width, h / img.height)
  const sw = w / scale
  const sh = h / scale
  g.drawImage(img, (img.width - sw) * ax, (img.height - sh) / 2, sw, sh, x, y, w, h)
}

/**
 * `scale` multiplies the canvas resolution (the layout stays in TILE units): 1.5 keeps the
 * words crisp when a tablet fills a phone screen up close.
 */
export function drawScreenTile(screen: Screen, index: number, photo?: HTMLImageElement | null, scale = 1.5): HTMLCanvasElement {
  const { w: W, h: H } = TILE
  const c = document.createElement('canvas')
  c.width = Math.round(W * scale)
  c.height = Math.round(H * scale)
  const g = c.getContext('2d')!
  g.scale(scale, scale)
  const pad = 40

  // A backdrop screen: the image full-bleed, with a dark fade at the bottom for the words.
  if (screen.backdrop) {
    g.fillStyle = '#111013'
    g.fillRect(0, 0, W, H)
    // Keep the left edge: that is where a cover usually puts its logo and title.
    if (photo) drawCover(g, photo, 0, 0, W, H, 0)
    const fade = g.createLinearGradient(0, H * 0.4, 0, H)
    fade.addColorStop(0, 'rgba(17,16,19,0)')
    fade.addColorStop(0.55, 'rgba(17,16,19,0.88)')
    fade.addColorStop(1, 'rgba(17,16,19,0.97)')
    g.fillStyle = fade
    g.fillRect(0, 0, W, H)
    g.fillStyle = screen.color
    g.fillRect(0, 0, W, 8)
    g.font = `700 30px ${UI}`
    const lines = wrap(g, screen.title, W - pad * 2, 2)
    const titleTop = H - pad - (lines.length - 1) * 36
    g.fillStyle = '#fff'
    lines.forEach((l, i) => g.fillText(l, pad, titleTop + i * 36))
    g.fillStyle = screen.color
    g.font = `700 26px ${UI}`
    g.fillText(screenNumber(index), pad, titleTop - 46)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    g.font = `600 17px ${UI}`
    g.letterSpacing = '4px'
    g.fillText(screen.kicker.toUpperCase(), pad + 50, titleTop - 49)
    g.letterSpacing = '0px'
    return c
  }

  // Background: near black, with the screen's color glowing in from the top left.
  g.fillStyle = '#111013'
  g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W * 0.15, H * 0.05, 10, W * 0.15, H * 0.05, W * 0.95)
  glow.addColorStop(0, `${screen.color}66`)
  glow.addColorStop(1, `${screen.color}00`)
  g.fillStyle = glow
  g.fillRect(0, 0, W, H)
  g.fillStyle = screen.color
  g.fillRect(0, 0, W, 8)

  // Number and kicker
  g.textBaseline = 'alphabetic'
  g.textAlign = 'left'
  g.fillStyle = screen.color
  g.font = `700 34px ${UI}`
  g.fillText(screenNumber(index), pad, 66)
  g.fillStyle = 'rgba(255,255,255,0.7)'
  g.font = `600 19px ${UI}`
  g.letterSpacing = '4px'
  g.fillText(screen.kicker.toUpperCase(), pad + 62, 62)
  g.letterSpacing = '0px'

  const titleAtBottom = () => {
    g.fillStyle = '#fff'
    g.font = `700 30px ${UI}`
    const lines = wrap(g, screen.title, W - pad * 2, 2)
    lines.forEach((l, i) => g.fillText(l, pad, H - pad - (lines.length - 1 - i) * 36))
  }

  if (screen.photos?.length) {
    const y = 92
    const h = H - y - 92
    g.save()
    roundRect(g, pad, y, W - pad * 2, h, 14)
    g.clip()
    if (photo) drawCover(g, photo, pad, y, W - pad * 2, h)
    else { g.fillStyle = `${screen.color}55`; g.fillRect(pad, y, W - pad * 2, h) }
    g.restore()
    g.fillStyle = '#fff'
    g.font = `700 30px ${UI}`
    g.fillText(wrap(g, screen.title, W - pad * 2, 1)[0], pad, H - pad)
  } else if (screen.stat) {
    g.fillStyle = '#fff'
    g.font = `700 190px ${UI}`
    g.fillText(String(screen.stat.value) + screen.stat.suffix, pad - 6, 268)
    g.fillStyle = 'rgba(255,255,255,0.78)'
    g.font = `500 26px ${UI}`
    g.fillText(wrap(g, screen.stat.label, W - pad * 2, 1)[0], pad, 312)
    titleAtBottom()
  } else if (screen.quote) {
    g.fillStyle = screen.color
    g.font = `700 150px ${CARVE}`
    g.fillText('“', pad - 8, 210)
    g.fillStyle = '#fff'
    g.font = `600 40px ${UI}`
    const lines = wrap(g, screen.quote, W - pad * 2, 3)
    lines.forEach((l, i) => g.fillText(l, pad, 230 + i * 48))
    g.fillStyle = 'rgba(255,255,255,0.7)'
    g.font = `500 22px ${UI}`
    g.fillText(`— ${screen.quoteBy ?? ''}`, pad, H - pad)
  } else if (screen.points?.length) {
    g.font = `700 34px ${UI}`
    screen.points.slice(0, 3).forEach((p, i) => {
      const y = 150 + i * 62
      g.fillStyle = screen.color
      g.beginPath()
      g.arc(pad + 9, y - 11, 9, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#fff'
      g.fillText(wrap(g, p.label, W - pad * 2 - 34, 1)[0], pad + 34, y)
    })
    titleAtBottom()
  } else {
    g.fillStyle = '#fff'
    g.font = `700 54px ${CARVE}`
    const lines = wrap(g, screen.title, W - pad * 2, 4)
    const top = H / 2 - ((lines.length - 1) * 62) / 2 + 30
    lines.forEach((l, i) => g.fillText(l, pad, top + i * 62))
  }
  return c
}

export function screenTileDataUrl(screen: Screen, index: number) {
  return drawScreenTile(screen, index, null, 1).toDataURL('image/webp', 0.85)
}
