import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer, MeshReflectorMaterial, RoundedBox, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset, content } from '../../content'
import { drawYearDisplay } from '../../lib/yearDisplay'
import { ALCOVE, COUNTER, COUNTER_PATH, DISPLAY, DISPLAY_INDEX, EXIT, HALL, PLATFORM_Y, TARGETS } from '../layout'
import { BLACK_WALL, CEILING, DARK_METAL, GOLD, LED, LED_SOFT, woodTexture } from './materials'
import { extrudeOutline, ribbon, strip, sweptBox } from './geometry'
import { Tablet, targetGlow, useTargetEvents } from './Tablet'
import { useWrap, type Phase } from '../../state/store'

/** Phases where the hall cannot be seen (the door is shut, or the end screen is up). */
const HALL_HIDDEN = new Set<Phase>(['doorClosed', 'end'])

const LOW_CEILING = 3.9

/** The framed prints in the alcove: the small copies of the first four photos in the content file. */
const PRINT = { w: 0.54, h: 0.42 }
const PRINT_PHOTOS = content.screens.flatMap((s) => s.photos ?? []).slice(0, 4).map((p) => asset(p.thumb))

/** The wood soffit's line across the ceiling: in from the right, over the alcove, along the back. */
const SOFFIT: [number, number][] = [
  [7, -2.6], [4.2, -3.8], [1.6, -3.0], [-1.2, -3.6], [-3.2, -6.0], [-4.2, -9.5],
  [-3.8, -12.3], [-1.6, -13.4], [2.4, -13.0], [5.2, -13.7], [7, -13.6],
]
const toCurve = (pts: [number, number][], y = 0) =>
  new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal')

/** Spot lights need a target object in the scene. */
function Spot({ from, to, color = '#fff1df', intensity = 90, angle = 0.5 }: { from: [number, number, number]; to: [number, number, number]; color?: string; intensity?: number; angle?: number }) {
  const target = useMemo(() => { const o = new THREE.Object3D(); o.position.set(...to); return o }, [to])
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} color={color} intensity={intensity} angle={angle} penumbra={0.85} distance={12} decay={1.5} />
    </>
  )
}

function Shell() {
  const reflections = useWrap((s) => s.quality === 'high')
  const backWall = useMemo(() => extrudeOutline((s) => {
    const x0 = EXIT.x - EXIT.w / 2
    const x1 = EXIT.x + EXIT.w / 2
    s.moveTo(HALL.minX, 0); s.lineTo(x0, 0); s.lineTo(x0, EXIT.h); s.lineTo(x1, EXIT.h); s.lineTo(x1, 0)
    s.lineTo(HALL.maxX, 0); s.lineTo(HALL.maxX, HALL.height); s.lineTo(HALL.minX, HALL.height); s.lineTo(HALL.minX, 0)
  }, 0.2), [])

  return (
    <group>
      <mesh position={[HALL.minX, HALL.height / 2, -HALL.depth / 2]} rotation-y={Math.PI / 2} material={BLACK_WALL}>
        <planeGeometry args={[HALL.depth, HALL.height]} />
      </mesh>
      <mesh position={[HALL.maxX, HALL.height / 2, -HALL.depth / 2]} rotation-y={-Math.PI / 2} material={BLACK_WALL}>
        <planeGeometry args={[HALL.depth, HALL.height]} />
      </mesh>
      <mesh geometry={backWall} position-z={-HALL.depth - 0.2} material={BLACK_WALL} />
      <mesh position={[0, HALL.height, -HALL.depth / 2]} rotation-x={Math.PI / 2} material={CEILING}>
        <planeGeometry args={[HALL.maxX - HALL.minX, HALL.depth]} />
      </mesh>
      {/* Satin dark floor: soft reflections on capable machines, a plain satin finish otherwise */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, -HALL.depth / 2 - 0.1]}>
        <planeGeometry args={[HALL.maxX - HALL.minX, HALL.depth - 0.2]} />
        {reflections ? <MeshReflectorMaterial
          color="#2a2826"
          roughness={0.72}
          metalness={0.15}
          mirror={0.45}
          blur={[700, 260]}
          resolution={256}
          mixBlur={1.4}
          mixStrength={3.2}
          depthScale={0.8}
          minDepthThreshold={0.25}
          maxDepthThreshold={1.4}
        /> : <meshStandardMaterial color="#2a2826" roughness={0.5} metalness={0.2} envMapIntensity={0.8} />}
      </mesh>
      {/* The lit line curving across the floor */}
      <mesh geometry={strip([[-2.4, -0.4], [0.4, -3.2], [3.1, -6.2], [4.8, -10.0], [5.3, -14.9]], 0.006, 0.009)} material={LED_SOFT} />
    </group>
  )
}

function Ceiling({ wood }: { wood: THREE.Texture }) {
  const { lowered, band, led } = useMemo(() => {
    const curve = toCurve(SOFFIT)
    // The lowered ceiling: everything outside the soffit's loop (front, left and back).
    const s = new THREE.Shape()
    s.moveTo(HALL.maxX, -0.2)
    curve.getPoints(220).forEach((p) => s.lineTo(p.x, p.z))
    s.lineTo(HALL.maxX, -HALL.depth); s.lineTo(HALL.minX, -HALL.depth); s.lineTo(HALL.minX, -0.2); s.lineTo(HALL.maxX, -0.2)
    return {
      lowered: new THREE.ShapeGeometry(s),
      band: ribbon(curve, LOW_CEILING, HALL.height - 0.01, 260),
      led: strip(SOFFIT, LOW_CEILING - 0.015, 0.028),
    }
  }, [])
  const woodMat = useMemo(() => {
    const t = wood.clone()
    t.repeat.set(1 / 6, 1)
    t.needsUpdate = true
    // The LED line under the band washes it with light, so it reads warm even in the dark.
    return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.32, roughness: 0.55, side: THREE.DoubleSide })
  }, [wood])

  const downlights: [number, number][] = [
    [-2.2, -1.4], [1.8, -1.2], [5.0, -1.4], [-4.0, -2.4], [-5.6, -3.2], [-5.9, -12.6], [-3.0, -14.2], [0.6, -14.3], [3.8, -14.3],
  ]

  return (
    <group>
      <mesh geometry={lowered} position-y={LOW_CEILING} rotation-x={Math.PI / 2} material={CEILING} />
      <mesh geometry={band} material={woodMat} />
      <mesh geometry={led} material={LED} />
      {/* LED curves up in the high ceiling */}
      <mesh geometry={strip([[6.9, -4.4], [3.6, -5.6], [1.6, -8.2], [2.6, -11.2], [6.9, -12.6]], HALL.height - 0.03, 0.022)} material={LED} />
      <mesh geometry={strip([[6.9, -6.0], [4.6, -7.0], [3.8, -8.6], [4.4, -10.2], [6.9, -11.0]], HALL.height - 0.03, 0.018)} material={LED_SOFT} />
      {/* A dark lighting truss in the high ceiling */}
      {[-6.6, -8.6, -10.6].map((z) => (
        <mesh key={z} position={[2.8, HALL.height - 0.35, z]} material={DARK_METAL}>
          <boxGeometry args={[3.2, 0.06, 0.06]} />
        </mesh>
      ))}
      {downlights.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, LOW_CEILING - 0.004, z]} rotation-x={Math.PI / 2} material={LED_SOFT}>
          <circleGeometry args={[0.055, 20]} />
        </mesh>
      ))}
    </group>
  )
}

function Alcove({ wood }: { wood: THREE.Texture }) {
  const { wall, platform, platformLed, counter } = useMemo(() => {
    const { z0, z1, height: h, radius: r } = ALCOVE
    // The wall face, drawn in its own (u = −z, v = y) plane, with a rounded opening.
    const u0 = -z0
    const u1 = -z1
    const wall = extrudeOutline((s) => {
      s.moveTo(0, 0); s.lineTo(u0, 0); s.lineTo(u0, h - r)
      s.absarc(u0 + r, h - r, r, Math.PI, Math.PI / 2, true)
      s.lineTo(u1 - r, h)
      s.absarc(u1 - r, h - r, r, Math.PI / 2, 0, true)
      s.lineTo(u1, 0); s.lineTo(HALL.depth, 0); s.lineTo(HALL.depth, HALL.height); s.lineTo(0, HALL.height); s.lineTo(0, 0)
    }, 0.25, 48)

    // The raised platform: a curved front edge out into the room.
    const edge: [number, number][] = [[-4.85, -2.4], [-3.1, -3.8], [-2.75, -7.6], [-3.05, -11.2], [-4.85, -12.8]]
    const edgeCurve = toCurve(edge)
    const platform = extrudeOutline((s) => {
      const pts = edgeCurve.getPoints(120)
      s.moveTo(pts[0].x, -pts[0].z)
      pts.forEach((p) => s.lineTo(p.x, -p.z))
      s.lineTo(-6.85, 12.8); s.lineTo(-6.85, 2.4); s.lineTo(pts[0].x, -pts[0].z)
    }, PLATFORM_Y, 8)

    return {
      wall,
      platform,
      platformLed: strip(edge, 0.012, 0.012),
      counter: sweptBox(COUNTER_PATH, COUNTER.depth, PLATFORM_Y, PLATFORM_Y + COUNTER.height, 140),
    }
  }, [])

  const mats = useMemo(() => {
    const top = wood.clone(); top.repeat.set(1 / 3, 1 / 2); top.needsUpdate = true
    const side = wood.clone(); side.repeat.set(1 / 4, 1); side.needsUpdate = true
    const floor = wood.clone(); floor.repeat.set(1 / 3, 1 / 3); floor.rotation = Math.PI / 2; floor.needsUpdate = true
    return {
      counterTop: new THREE.MeshStandardMaterial({ map: top, roughness: 0.45, side: THREE.DoubleSide }),
      counterSide: new THREE.MeshStandardMaterial({ map: side, roughness: 0.55, side: THREE.DoubleSide }),
      platformTop: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.5 }),
      // Warm, softly self-lit plaster inside the alcove
      gold: new THREE.MeshStandardMaterial({ color: '#e3bd72', emissive: '#9c6c22', emissiveIntensity: 0.36, roughness: 0.8, side: THREE.BackSide }),
    }
  }, [wood])

  // Small framed prints of the meetup photos on the alcove's back wall, cropped to fill.
  const photos = useTexture(PRINT_PHOTOS)
  const prints = useMemo(() => photos.map((src) => {
    const t = src.clone()
    t.colorSpace = THREE.SRGBColorSpace
    const img = t.image as { width: number; height: number }
    const aspect = img.width / img.height
    const want = PRINT.w / PRINT.h
    if (aspect > want) { t.repeat.set(want / aspect, 1); t.offset.set((1 - want / aspect) / 2, 0) }
    else { t.repeat.set(1, aspect / want); t.offset.set(0, (1 - aspect / want) / 2) }
    t.needsUpdate = true
    return t
  }), [photos])
  useEffect(() => () => prints.forEach((t) => t.dispose()), [prints])

  const backX = ALCOVE.wallX - 0.25 - ALCOVE.depth

  return (
    <group>
      <mesh geometry={wall} position-x={ALCOVE.wallX - 0.25} rotation-y={Math.PI / 2} material={BLACK_WALL} />
      <mesh position={[backX + ALCOVE.depth / 2, ALCOVE.height / 2, (ALCOVE.z0 + ALCOVE.z1) / 2]} material={mats.gold}>
        <boxGeometry args={[ALCOVE.depth, ALCOVE.height, ALCOVE.z0 - ALCOVE.z1]} />
      </mesh>
      {/* Cove light along the top of the opening, inside */}
      <mesh geometry={strip([[ALCOVE.wallX - 0.32, ALCOVE.z0 - 1.2], [ALCOVE.wallX - 0.32, ALCOVE.z1 + 1.2]], ALCOVE.height - 0.04, 0.02)} material={LED} />

      <mesh geometry={platform} rotation-x={-Math.PI / 2} material={[mats.platformTop, BLACK_WALL]} />
      <mesh geometry={platformLed} material={LED} />
      <mesh geometry={counter} material={[mats.counterTop, mats.counterSide]} />

      {prints.map((t, i) => (
        <group key={i} position={[backX + 0.02, 2.15, -5.4 - i * 1.75]} rotation-y={Math.PI / 2}>
          <mesh position-z={-0.01}><boxGeometry args={[PRINT.w + 0.08, PRINT.h + 0.08, 0.02]} /><meshStandardMaterial color="#1a1a1a" /></mesh>
          <mesh position-z={0.002}><planeGeometry args={[PRINT.w, PRINT.h]} /><meshStandardMaterial map={t} roughness={0.6} /></mesh>
        </group>
      ))}

      <pointLight position={[-5.5, 2.7, -5.8]} color="#ffcf8a" intensity={5} distance={5.5} decay={1.4} />
      <pointLight position={[-5.5, 2.7, -9.6]} color="#ffcf8a" intensity={5} distance={5.5} decay={1.4} />

      {TARGETS.filter((t) => t.kind === 'screen').map((t) => <Tablet key={t.index} target={t} />)}
    </group>
  )
}

function TubChair({ x, z, yaw }: { x: number; z: number; yaw: number }) {
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6f6c69', roughness: 0.95, side: THREE.DoubleSide }), [])
  const rim = useMemo(() => {
    const g = new THREE.TorusGeometry(0.37, 0.06, 12, 40, Math.PI * 1.25)
    g.rotateX(Math.PI / 2)
    g.rotateY(Math.PI * 1.125)
    return g
  }, [])
  return (
    <group position={[x, 0, z]} rotation-y={yaw}>
      <mesh position-y={0.3} material={fabric}><cylinderGeometry args={[0.36, 0.33, 0.16, 32]} /></mesh>
      <RoundedBox args={[0.62, 0.13, 0.58]} radius={0.06} position={[0, 0.44, 0.03]} material={fabric} />
      <mesh position-y={0.62} material={fabric}><cylinderGeometry args={[0.39, 0.37, 0.42, 40, 1, true, Math.PI * 0.375, Math.PI * 1.25]} /></mesh>
      <mesh geometry={rim} position-y={0.83} material={fabric} />
      {[[0.22, 0.22], [-0.22, 0.22], [0.22, -0.22], [-0.22, -0.22]].map(([lx, lz]) => (
        <mesh key={`${lx}${lz}`} position={[lx, 0.11, lz]} rotation={[lz * 0.5, 0, -lx * 0.5]} material={DARK_METAL}>
          <cylinderGeometry args={[0.012, 0.01, 0.24, 8]} />
        </mesh>
      ))}
    </group>
  )
}

function SideTable({ x, z, r = 0.3, h = 0.46 }: { x: number; z: number; r?: number; h?: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={h}><cylinderGeometry args={[r, r, 0.025, 40]} /><meshStandardMaterial color="#efece7" roughness={0.3} /></mesh>
      <mesh position-y={h / 2} material={DARK_METAL}><cylinderGeometry args={[0.018, 0.018, h, 10]} /></mesh>
      <mesh position-y={0.01} material={DARK_METAL}><cylinderGeometry args={[r * 0.55, r * 0.6, 0.02, 32]} /></mesh>
    </group>
  )
}

function Lounge() {
  return (
    <group>
      <TubChair x={0.55} z={-5.9} yaw={2.5} />
      <TubChair x={2.45} z={-5.6} yaw={-2.6} />
      <TubChair x={1.15} z={-7.9} yaw={0.55} />
      <TubChair x={3.05} z={-7.5} yaw={-0.85} />
      <SideTable x={1.65} z={-6.7} r={0.34} />
      <SideTable x={0.2} z={-7.1} r={0.22} h={0.42} />
      <SideTable x={3.4} z={-6.4} r={0.22} h={0.42} />
    </group>
  )
}

function WallDisplay() {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const events = useTargetEvents(DISPLAY_INDEX)
  const map = useMemo(() => {
    const t = new THREE.CanvasTexture(drawYearDisplay())
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [])
  useEffect(() => () => map.dispose(), [map])
  // Redraw once the web fonts are ready, in case the first draw used a fallback font.
  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => {
      if (!alive) return
      map.image = drawYearDisplay()
      map.needsUpdate = true
    })
    return () => { alive = false }
  }, [map])
  useFrame((_, dt) => {
    if (!mat.current) return
    const k = targetGlow(DISPLAY_INDEX) * 0.95
    const c = mat.current.color
    c.setScalar(c.r + (k - c.r) * Math.min(1, dt * 8))
  })

  const { x, y, z, w, h } = DISPLAY
  const tableX = HALL.maxX - 0.75
  const devices = [-1.3, -0.6, 0.15, 0.85, 1.45]
  return (
    <group>
      <group position={[x, y, z]} rotation-y={-Math.PI / 2} {...events}>
        <mesh userData={{ target: DISPLAY_INDEX }}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial ref={mat} map={map} toneMapped={false} />
        </mesh>
        {/* Thin gold frame */}
        {[[0, h / 2 + 0.02, w + 0.08, 0.035], [0, -h / 2 - 0.02, w + 0.08, 0.035], [w / 2 + 0.02, 0, 0.035, h + 0.04], [-w / 2 - 0.02, 0, 0.035, h + 0.04]].map(([fx, fy, fw, fh], i) => (
          <mesh key={i} position={[fx, fy, 0.01]} material={GOLD}><boxGeometry args={[fw, fh, 0.03]} /></mesh>
        ))}
      </group>
      {/* Gold-framed table with a few devices on it */}
      <group position={[tableX, 0, z]}>
        <mesh position-y={0.86}><boxGeometry args={[0.7, 0.04, 3.7]} /><meshStandardMaterial color="#efe9df" roughness={0.4} /></mesh>
        <mesh position-y={0.83} material={GOLD}><boxGeometry args={[0.72, 0.03, 3.72]} /></mesh>
        {[[-0.33, -1.83], [0.33, -1.83], [-0.33, 1.83], [0.33, 1.83]].map(([lx, lz]) => (
          <mesh key={`${lx}${lz}`} position={[lx, 0.42, lz]} material={GOLD}><boxGeometry args={[0.03, 0.84, 0.03]} /></mesh>
        ))}
        {devices.map((dz, i) => (
          <group key={dz} position={[0, 0.88, dz]} rotation-y={-Math.PI / 2}>
            <mesh position={[0, 0.12, 0]} rotation-x={-0.3} material={DARK_METAL}><boxGeometry args={[0.3, 0.21, 0.012]} /></mesh>
            <mesh position={[0, 0.12, 0.008]} rotation-x={-0.3}>
              <planeGeometry args={[0.27, 0.18]} />
              <meshBasicMaterial color={new THREE.Color(content.screens[i % content.screens.length].color).multiplyScalar(0.55)} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      <pointLight position={[x - 1.2, y, z]} color="#f2f5ff" intensity={4} distance={6} decay={1.6} />
    </group>
  )
}

/** A lit green EXIT sign over the opening. */
function exitSign() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 96
  const g = c.getContext('2d')!
  g.fillStyle = '#0f7a3c'
  g.fillRect(0, 0, 256, 96)
  g.fillStyle = '#ffffff'
  g.font = '700 54px "Space Grotesk", system-ui, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('EXIT  →', 128, 50)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Exit() {
  const sign = useMemo(exitSign, [])
  useEffect(() => () => sign.dispose(), [sign])
  const d = 3
  const cx = EXIT.x
  const back = -HALL.depth - 0.2
  return (
    <group>
      <mesh position={[cx, EXIT.h / 2, back - d / 2]}>
        <boxGeometry args={[EXIT.w, EXIT.h, d]} />
        <meshStandardMaterial color="#2b2c2f" roughness={0.8} side={THREE.BackSide} />
      </mesh>
      {/* A lit panel at the end of the exit passage */}
      <mesh position={[cx + 0.2, 1.45, back - d + 0.02]}>
        <planeGeometry args={[0.7, 1.3]} />
        <meshBasicMaterial color={new THREE.Color('#e8eef8').multiplyScalar(1.4)} toneMapped={false} />
      </mesh>
      <pointLight position={[cx, 2.2, back - 1.2]} color="#dfe8ff" intensity={4} distance={5} decay={1.5} />
      <mesh position={[cx, EXIT.h + 0.32, -HALL.depth + 0.02]}>
        <planeGeometry args={[0.6, 0.225]} />
        <meshBasicMaterial map={sign} color={new THREE.Color(1.6, 1.6, 1.6)} toneMapped={false} />
      </mesh>
      <pointLight position={[cx, EXIT.h + 0.3, -HALL.depth + 0.3]} color="#4dff95" intensity={0.8} distance={2.5} decay={1.6} />
      {/* LED reveal around the opening */}
      <mesh geometry={strip([[cx - EXIT.w / 2 - 0.03, -HALL.depth + 0.01], [cx + EXIT.w / 2 + 0.03, -HALL.depth + 0.01]], EXIT.h + 0.03, 0.012)} material={LED_SOFT} />
    </group>
  )
}

/** The exhibition hall behind the door (z < 0). */
export function Hall() {
  const wood = useMemo(() => woodTexture(4), [])
  useEffect(() => () => wood.dispose(), [wood])

  // Behind the shut door the hall still costs a full draw (and a reflection pass) every
  // frame, so hide its meshes then. Lights stay on: changing the light count would make
  // three.js recompile the door's shaders, a hitch right as it opens.
  const root = useRef<THREE.Group>(null)
  useEffect(() => {
    const apply = (phase: Phase) => {
      const show = !HALL_HIDDEN.has(phase)
      root.current?.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.visible = show })
    }
    apply(useWrap.getState().phase)
    return useWrap.subscribe((s, prev) => { if (s.phase !== prev.phase) apply(s.phase) })
  }, [])

  return (
    <group ref={root}>
      {/* Soft image-based light for believable reflections on the floor, wood and chairs */}
      <Environment resolution={256} frames={1} environmentIntensity={0.5}>
        <Lightformer form="ring" intensity={2.2} color="#fff4e6" position={[3, 4.9, -8.5]} rotation-x={Math.PI / 2} scale={[5, 5, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffcf8a" position={[-6, 1.6, -7.5]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={2} color="#f4f7ff" position={[6.9, 2.5, -10]} rotation-y={-Math.PI / 2} scale={[4.2, 2.3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 3.9, -2]} rotation-x={Math.PI / 2} scale={[12, 0.2, 1]} />
      </Environment>

      <Shell />
      <Ceiling wood={wood} />
      <Alcove wood={wood} />
      <Lounge />
      <WallDisplay />
      <Exit />

      {/* Soft fill so the dark finishes still read */}
      <pointLight position={[0.5, 3.4, -4]} color="#ffe9d0" intensity={6} distance={10} decay={1.4} />
      <pointLight position={[3, 4.4, -8.5]} color="#fff1e2" intensity={8} distance={11} decay={1.4} />
      <pointLight position={[-0.6, 3.4, -12.6]} color="#ffe9d0" intensity={6} distance={10} decay={1.4} />
      <pointLight position={[4.6, 3.4, -13.4]} color="#ffe9d0" intensity={4} distance={8} decay={1.4} />

      {/* Wall washers: scallops of light down the back wall, gallery style */}
      {[-5.4, -3.0, 2.0, 4.6].map((x) => (
        <Spot key={x} from={[x, 3.85, -14.55]} to={[x, 0.6, -14.95]} intensity={60} angle={0.42} />
      ))}

      <Spot from={[-1.6, 3.85, -1.6]} to={[-1.6, 0, -2.2]} intensity={77} angle={0.55} />
      <Spot from={[1.6, 4.9, -6.8]} to={[1.7, 0, -6.8]} intensity={119} angle={0.42} />
      <Spot from={[-0.4, 3.85, -13.6]} to={[-0.4, 0, -13.2]} intensity={70} angle={0.55} />
      <Spot from={[5.2, 4.9, -10]} to={[6.3, 0.9, -10]} intensity={77} angle={0.5} />
      <Spot from={[-3.6, 3.85, -7.6]} to={[-5.2, 1.1, -7.6]} color="#ffe2b8" intensity={55} angle={0.75} />
    </group>
  )
}
