import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset, content } from '../../content'
import { drawScreenTile } from '../../lib/screenTiles'
import { FlashLimiter } from '../../lib/flashLimiter'
import { useWrap } from '../../state/store'
import { introFrameZ } from '../layout'
import { rig } from '../rig'

const FRAME_W = 0.95
const FRAME_H = 0.68
const BASE = 0.82
/** Rise 30 ms, then decay: the whole flash is over in ~150 ms. */
const flashCurve = (ms: number) => (ms < 0 ? 0 : ms < 30 ? ms / 30 : Math.exp(-(ms - 30) / 45))

interface Slot { z: number; x: number; y: number; ry: number; tilt: number }

function useSlots(count: number) {
  return useMemo<Slot[]>(() => {
    const out: Slot[] = []
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0
      const z = introFrameZ(i, count) + (left ? 0.5 : -0.5)
      out.push({
        z,
        // Floating in the air either side of the flight line through the hall.
        x: (left ? -1 : 1) * 1.35,
        y: 1.25 + ((i * 53) % 5) * 0.14,
        ry: (left ? 1 : -1) * 0.75,
        tilt: (((i * 29) % 9) - 4) * 0.015,
      })
    }
    return out
  }, [count])
}

/** Textures drawn from the memory-lab screens, the first one nearest the door. */
function useGeneratedTextures(count: number) {
  // One texture per screen (they repeat along the flight), drawn at normal resolution:
  // the frames rush past, so extra detail would only cost memory.
  const unique = useMemo(
    () =>
      content.screens.map((screen, n) => {
        const t = new THREE.CanvasTexture(drawScreenTile(screen, n, null, 1))
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        return t
      }),
    [],
  )
  useEffect(() => () => unique.forEach((t) => t.dispose()), [unique])
  return useMemo(() => Array.from({ length: count }, (_, i) => unique[i % unique.length]), [count, unique])
}

function PhotoTextures({ children }: { children: (t: THREE.Texture[]) => React.ReactNode }) {
  const textures = useTexture(content.memories.map((m) => asset(m.src)))
  textures.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace))
  return <>{children(textures)}</>
}

function GeneratedTextures({ children }: { children: (t: THREE.Texture[]) => React.ReactNode }) {
  return <>{children(useGeneratedTextures(18))}</>
}

/** Memory frames floating through the hall. Real photos when the content file lists them. */
export function MemoryFrames() {
  const Source = content.memories.length > 0 ? PhotoTextures : GeneratedTextures
  return <Source>{(textures) => <Frames textures={textures} />}</Source>
}

function Frames({ textures }: { textures: THREE.Texture[] }) {
  const slots = useSlots(textures.length)
  const meshes = useRef<(THREE.Mesh | null)[]>([])
  const group = useRef<THREE.Group>(null)
  const state = useRef(slots.map(() => ({ passed: false, flashAt: -1 })))
  const limiter = useMemo(() => new FlashLimiter(), [])
  const introRun = useWrap((s) => s.introRun)

  useEffect(() => {
    state.current = slots.map(() => ({ passed: false, flashAt: -1 }))
    limiter.reset()
  }, [introRun, slots, limiter])

  useFrame(() => {
    // The frames belong to the rewind only.
    if (group.current) group.current.visible = rig.introFx > 0.01
    const now = performance.now()
    slots.forEach((slot, i) => {
      const m = meshes.current[i]
      const s = state.current[i]
      if (!m) return
      // The camera flies backward (+z) facing −z: a frame enters view once the camera passes it.
      if (!s.passed && rig.camZ > slot.z + 0.5) {
        s.passed = true
        if (rig.flashing && limiter.tryFlash(now)) s.flashAt = now
      }
      const f = s.flashAt < 0 ? 0 : flashCurve(now - s.flashAt)
      const mat = m.material as THREE.MeshBasicMaterial
      mat.color.setScalar(BASE + f * 1.9)
      m.scale.setScalar(1 + f * 0.06)
    })
  })

  return (
    <group ref={group}>
      {slots.map((slot, i) => (
        <mesh
          key={i}
          ref={(el) => { meshes.current[i] = el }}
          position={[slot.x, slot.y, slot.z]}
          rotation={[0, slot.ry, slot.tilt]}
        >
          <planeGeometry args={[FRAME_W, FRAME_H]} />
          <meshBasicMaterial map={textures[i]} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
