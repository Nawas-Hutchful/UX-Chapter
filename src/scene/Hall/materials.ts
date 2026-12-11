import * as THREE from 'three'

/**
 * Procedural oak veneer (no texture download needed): long wavy grain along u, with
 * a seam between panels every `planks`-th of the width, like the wood-clad soffit.
 */
export function woodTexture(planks = 4, seed = 7) {
  const W = 2048
  const H = 512
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  let s = seed
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)

  const base = g.createLinearGradient(0, 0, 0, H)
  base.addColorStop(0, '#c6925c')
  base.addColorStop(0.5, '#b98450')
  base.addColorStop(1, '#c99a66')
  g.fillStyle = base
  g.fillRect(0, 0, W, H)

  const pw = W / planks
  for (let p = 0; p < planks; p++) {
    // Each plank a slightly different tone.
    g.fillStyle = `rgba(${r() < 0.5 ? '90,50,20' : '230,190,140'},${0.04 + r() * 0.08})`
    g.fillRect(p * pw, 0, pw, H)
    // Grain: long, gently wandering lines.
    for (let i = 0; i < 90; i++) {
      const y0 = r() * H
      const amp = 2 + r() * 10
      const freq = 0.002 + r() * 0.006
      const phase = r() * 10
      g.strokeStyle = `rgba(${r() < 0.7 ? '88,48,18' : '240,205,160'},${0.05 + r() * 0.16})`
      g.lineWidth = 0.6 + r() * 2.2
      g.beginPath()
      for (let x = p * pw; x <= (p + 1) * pw; x += 8) {
        const y = y0 + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3.1) * amp * 0.3
        if (x === p * pw) g.moveTo(x, y)
        else g.lineTo(x, y)
      }
      g.stroke()
    }
    // Seam
    g.fillStyle = 'rgba(40,22,10,0.55)'
    g.fillRect(p * pw, 0, 2, H)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

export const BLACK_WALL = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.82, metalness: 0 })
export const CEILING = new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.9, side: THREE.DoubleSide })
/** LED strip: bright enough to bloom. */
export const LED = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6ea').multiplyScalar(3.2), toneMapped: false })
export const LED_SOFT = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6ea').multiplyScalar(1.6), toneMapped: false })
export const GOLD = new THREE.MeshStandardMaterial({ color: '#c9a050', metalness: 0.85, roughness: 0.3 })
export const DARK_METAL = new THREE.MeshStandardMaterial({ color: '#1b1b1d', metalness: 0.6, roughness: 0.4 })
