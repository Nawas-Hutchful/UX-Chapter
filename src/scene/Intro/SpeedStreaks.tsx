import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { HALL } from '../layout'

/** Streaks run along the hall's side walls and under its lowered ceiling. */
const HALF = HALL.maxX - 0.1
const TOP = 3.85
import { rig } from '../rig'

const COUNT = 160

/** Thin light streaks along the walls that stretch with camera speed: the "rewind" blur. */
export function SpeedStreaks() {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const points = useMemo(() => {
    let s = 7
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: COUNT }, () => {
      const onCeiling = r() < 0.3
      const side = r() < 0.5 ? -1 : 1
      return new THREE.Vector3(
        onCeiling ? (r() - 0.5) * HALF * 1.6 : side * (HALF - r() * 0.3),
        onCeiling ? TOP - r() * 0.2 : 0.15 + r() * (TOP - 0.4),
        -1 - r() * (HALL.depth - 2),
      )
    })
  }, [])
  const m4 = useMemo(() => new THREE.Matrix4(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const sc = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    if (!mesh.current || !mat.current) return
    const k = rig.introFx * Math.min(rig.speed / 28, 1)
    mesh.current.visible = k > 0.02
    if (!mesh.current.visible) return
    mat.current.opacity = k * 0.5
    sc.set(1, 1, 0.3 + k * 6)
    points.forEach((p, i) => mesh.current!.setMatrixAt(i, m4.compose(p, q, sc)))
    mesh.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <boxGeometry args={[0.012, 0.012, 1]} />
      <meshBasicMaterial ref={mat} color="#fff3e6" transparent opacity={0} toneMapped={false}
        blending={THREE.AdditiveBlending} depthWrite={false} />
    </instancedMesh>
  )
}
