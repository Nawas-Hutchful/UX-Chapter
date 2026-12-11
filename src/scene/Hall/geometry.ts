import * as THREE from 'three'

/** A vertical band following a horizontal curve, from y0 to y1. UV u runs along the length (in meters). */
export function ribbon(curve: THREE.Curve<THREE.Vector3>, y0: number, y1: number, samples = 160) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const len = curve.getLength()
  for (let i = 0; i <= samples; i++) {
    const p = curve.getPointAt(i / samples)
    pos.push(p.x, y0, p.z, p.x, y1, p.z)
    uv.push((i / samples) * len, 0, (i / samples) * len, 1)
    if (i < samples) {
      const a = i * 2
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** A thin tube along a curve lifted to height y (LED strips). */
export function strip(points: [number, number][], y: number, radius = 0.02) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal')
  return new THREE.TubeGeometry(curve, Math.max(48, points.length * 40), radius, 8, false)
}

/**
 * A box swept along a horizontal curve: `width` across the curve, from y0 to y1.
 * Groups: 0 = top, 1 = sides and ends. UV u runs along the length in meters.
 */
export function sweptBox(curve: THREE.Curve<THREE.Vector3>, width: number, y0: number, y1: number, samples = 120) {
  const len = curve.getLength()
  const rows: THREE.Vector3[][] = []
  for (let i = 0; i <= samples; i++) {
    const u = i / samples
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u)
    const n = new THREE.Vector3(t.z, 0, -t.x).normalize().multiplyScalar(width / 2)
    const a = p.clone().add(n)
    const b = p.clone().sub(n)
    rows.push([
      new THREE.Vector3(a.x, y0, a.z), new THREE.Vector3(a.x, y1, a.z),
      new THREE.Vector3(b.x, y1, b.z), new THREE.Vector3(b.x, y0, b.z),
    ])
  }
  const pos: number[] = []
  const uv: number[] = []
  const g = new THREE.BufferGeometry()
  const quad = (p0: THREE.Vector3, p1: THREE.Vector3, p2: THREE.Vector3, p3: THREE.Vector3, u0: number, u1: number) => {
    for (const p of [p0, p1, p2, p0, p2, p3]) pos.push(p.x, p.y, p.z)
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1)
  }
  // Top
  for (let i = 0; i < samples; i++) {
    const [, a1, b1] = rows[i]
    const [, a2, b2] = rows[i + 1]
    quad(a1, a2, b2, b1, (i / samples) * len, ((i + 1) / samples) * len)
  }
  const topCount = pos.length / 3
  // Sides: a-side (0→1) and b-side (2→3)
  for (let i = 0; i < samples; i++) {
    const [a0, a1, b1, b0] = rows[i]
    const [c0, c1, d1, d0] = rows[i + 1]
    const u0 = (i / samples) * len
    const u1 = ((i + 1) / samples) * len
    quad(a0, c0, c1, a1, u0, u1)
    quad(b0, b1, d1, d0, u0, u1)
  }
  // Ends
  const [s0, s1, s2, s3] = rows[0]
  quad(s0, s1, s2, s3, 0, 1)
  const [e0, e1, e2, e3] = rows[samples]
  quad(e0, e3, e2, e1, 0, 1)

  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  g.addGroup(0, topCount, 0)
  g.addGroup(topCount, pos.length / 3 - topCount, 1)
  return g
}

/** A 2D outline (x, y) extruded `depth` along +z. */
export function extrudeOutline(build: (s: THREE.Shape) => void, depth: number, curveSegments = 32) {
  const s = new THREE.Shape()
  build(s)
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments })
}
