import * as THREE from 'three'
import { DOOR } from './layout'

const WALL = new THREE.MeshStandardMaterial({ color: '#17130F', roughness: 0.92 })
const FLOOR = new THREE.MeshStandardMaterial({ color: '#0f0c0a', roughness: 0.32, metalness: 0.1 })

const doorTarget = new THREE.Object3D()
doorTarget.position.set(0, 1.3, 0)

/**
 * The dark room outside the door (z > 0): a wall with an opening and a polished floor.
 * One soft warm light from above the viewer is the only light, so the door is the star.
 */
export function Room() {
  const W = DOOR.width + 0.02
  const H = DOOR.height + 0.01
  const wallW = 16
  const wallH = 7
  const side = (wallW - W) / 2

  return (
    <group>
      <mesh position={[-(W / 2 + side / 2), wallH / 2, -0.1]} material={WALL}>
        <boxGeometry args={[side, wallH, 0.2]} />
      </mesh>
      <mesh position={[W / 2 + side / 2, wallH / 2, -0.1]} material={WALL}>
        <boxGeometry args={[side, wallH, 0.2]} />
      </mesh>
      <mesh position={[0, H + (wallH - H) / 2, -0.1]} material={WALL}>
        <boxGeometry args={[W, wallH - H, 0.2]} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 6]} material={FLOOR}>
        <planeGeometry args={[wallW, 14]} />
      </mesh>

      <ambientLight intensity={0.05} color="#ffd9b0" />
      <primitive object={doorTarget} />
      <spotLight position={[0, 4.6, 5]} target={doorTarget} color="#ffd2a1" intensity={18} angle={0.36} penumbra={1} distance={14} decay={1.4} />
    </group>
  )
}
