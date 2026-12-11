import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '../../content'
import { CASING, DOOR, DOOR_IMAGE } from '../layout'
import { rig } from '../rig'

/** Crop a region of the reference photo (pixel coords, origin top-left) into a texture. */
function crop(base: THREE.Texture, x0: number, x1: number, y0: number, y1: number, flipX = false) {
  const t = base.clone()
  const { w, h } = DOOR_IMAGE
  t.repeat.set(((x1 - x0) / w) * (flipX ? -1 : 1), (y1 - y0) / h)
  t.offset.set((flipX ? x1 : x0) / w, 1 - y1 / h)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.needsUpdate = true
  return t
}

const WOOD_EDGE = new THREE.MeshStandardMaterial({ color: '#6b3a1a', roughness: 0.6 })

/**
 * Milestone 1 door: a hinged slab wearing the inspiration photo's door leaf.
 * Milestone 2 replaces the face with PBR wood plus the carved text and grooves.
 */
export function Door() {
  const photo = useTexture(asset('textures/door-reference.webp'))
  const pivot = useRef<THREE.Group>(null)

  const { leafMats, sideMat, topMat } = useMemo(() => {
    const { leaf, casing } = DOOR_IMAGE
    const face = (flip: boolean) =>
      new THREE.MeshStandardMaterial({ map: crop(photo, leaf.x0, leaf.x1, leaf.y0, leaf.y1, flip), roughness: 0.5, metalness: 0 })
    // Box face order: +x, -x, +y, -y, +z (front, room side), -z (back, hallway side)
    const leafMats = [WOOD_EDGE, WOOD_EDGE, WOOD_EDGE, WOOD_EDGE, face(false), face(true)]
    const sideMat = new THREE.MeshStandardMaterial({ map: crop(photo, casing.x0, casing.x1, leaf.y0, leaf.y1), roughness: 0.55 })
    const topMat = new THREE.MeshStandardMaterial({ map: crop(photo, casing.x0, leaf.x1 + (leaf.x0 - casing.x0), casing.y0, leaf.y0), roughness: 0.55 })
    return { leafMats, sideMat, topMat }
  }, [photo])

  useFrame(() => {
    if (pivot.current) pivot.current.rotation.y = rig.doorAngle
  })

  const W = DOOR.width
  const H = DOOR.height
  const leafW = W - DOOR.gap * 2
  const leafH = H - DOOR.gap
  const cw = CASING.width

  return (
    <group>
      {/* Leaf, hinged on its right edge (the handle is on the left in the reference). */}
      <group ref={pivot} position={[W / 2 - DOOR.gap, 0, -DOOR.thickness / 2 - 0.012]}>
        <mesh position={[-leafW / 2, leafH / 2, 0]} material={leafMats}>
          <boxGeometry args={[leafW, leafH, DOOR.thickness]} />
        </mesh>
      </group>

      {/* Casing around the opening, proud of the wall */}
      <mesh position={[-W / 2 - cw / 2, (H + cw) / 2, CASING.depth / 2]} material={sideMat}>
        <boxGeometry args={[cw, H + cw, CASING.depth]} />
      </mesh>
      <mesh position={[W / 2 + cw / 2, (H + cw) / 2, CASING.depth / 2]} material={sideMat}>
        <boxGeometry args={[cw, H + cw, CASING.depth]} />
      </mesh>
      <mesh position={[0, H + cw / 2, CASING.depth / 2]} material={topMat}>
        <boxGeometry args={[W + cw * 2, cw, CASING.depth]} />
      </mesh>

      {/* Jambs inside the wall thickness */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 + 0.01), H / 2, -0.1]} material={WOOD_EDGE}>
          <boxGeometry args={[0.02, H, 0.2]} />
        </mesh>
      ))}
      <mesh position={[0, H + 0.01, -0.1]} material={WOOD_EDGE}>
        <boxGeometry args={[W, 0.02, 0.2]} />
      </mesh>

      <DoorGlow />
    </group>
  )
}

/** The colored light that leaks from the gap as the door slams during the intro (rig.glow). */
function DoorGlow() {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const flood = useRef<THREE.PointLight>(null)

  const ring = useMemo(() => {
    const ow = DOOR.width / 2 + 0.03, oh = DOOR.height + 0.03
    const iw = DOOR.width / 2 - 0.012, ih = DOOR.height - 0.012
    const s = new THREE.Shape()
    s.moveTo(-ow, 0); s.lineTo(ow, 0); s.lineTo(ow, oh); s.lineTo(-ow, oh); s.lineTo(-ow, 0)
    const hole = new THREE.Path()
    hole.moveTo(-iw, 0.02); hole.lineTo(-iw, ih); hole.lineTo(iw, ih); hole.lineTo(iw, 0.02); hole.lineTo(-iw, 0.02)
    s.holes.push(hole)
    return new THREE.ShapeGeometry(s)
  }, [])

  useFrame(({ clock }) => {
    const flicker = 0.92 + Math.sin(clock.elapsedTime * 7.3) * 0.04 + Math.sin(clock.elapsedTime * 13.1) * 0.04
    // Light only leaks through a gap: none while the door stands open.
    const closed = 1 - Math.min(1, Math.abs(rig.doorAngle) / 0.25)
    const k = rig.glow * closed * closed * flicker
    if (mat.current) {
      mat.current.opacity = k
      mat.current.color.setRGB(1.6, 0.9, 0.7)
    }
    if (light.current) light.current.intensity = k * 6
    // Scene 3: hallway color pouring out into the dark room as the door opens.
    if (flood.current) flood.current.intensity = rig.flood * 9
  })

  return (
    <group position={[0, 0, -0.07]}>
      <mesh geometry={ring}>
        <meshBasicMaterial ref={mat} transparent opacity={0} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight ref={light} position={[0, 1.2, -0.25]} color="#ffd9a8" intensity={0} distance={6} decay={1.6} />
      <pointLight ref={flood} position={[0, 1.9, -1.4]} color="#ffe6c8" intensity={0} distance={10} decay={1.4} />
    </group>
  )
}
