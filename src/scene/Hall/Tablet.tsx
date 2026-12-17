import { useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { asset } from '../../content'
import { drawScreenTile } from '../../lib/screenTiles'
import { useWrap } from '../../state/store'
import { COUNTER, PLATFORM_Y, TABLET, type Target } from '../layout'
import { rig } from '../rig'
import { DARK_METAL } from './materials'

export const CLICKABLE = new Set(['hallway', 'facing', 'returning'])

/** Shared pointer handling for anything you can step up to (tablets and the wall display). */
export function useTargetEvents(index: number) {
  const isMine = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.intersections[0]?.object.userData.target === index && CLICKABLE.has(useWrap.getState().phase)
  const unhover = () => {
    if (rig.hoverTarget === index) { rig.hoverTarget = -1; document.body.classList.remove('is-over-target') }
  }
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      // A drag to look around that happens to end on a screen is not a click on it.
      if (e.delta > 10 || !isMine(e)) return
      e.stopPropagation()
      useWrap.getState().faceTarget(index)
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => {
      if (!isMine(e)) { unhover(); return }
      e.stopPropagation()
      if (rig.hoverTarget !== index) { rig.hoverTarget = index; document.body.classList.add('is-over-target') }
    },
    onPointerOut: unhover,
  }
}

/** Brightness for a target: a lift on hover, more while it is the one you face. */
export function targetGlow(index: number) {
  const { phase, activeTarget } = useWrap.getState()
  if ((phase === 'facing' || phase === 'card') && activeTarget === index) return 1.0
  return rig.hoverTarget === index ? 1.1 : 0.88
}

/** One memory-lab tablet on a stand, leaning back slightly, showing its memory. */
export function Tablet({ target }: { target: Target }) {
  const screen = useRef<THREE.MeshBasicMaterial>(null)
  const events = useTargetEvents(target.index)
  const map = useMemo(() => {
    const t = new THREE.CanvasTexture(drawScreenTile(target.screen!, target.index))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [target])
  useEffect(() => () => map.dispose(), [map])
  // Redraw once the web fonts are ready (the first draw may have used a fallback font),
  // and again once a photo or backdrop screen's image has loaded.
  useEffect(() => {
    let alive = true
    let img: HTMLImageElement | null = null
    const redraw = () => {
      if (!alive) return
      map.image = drawScreenTile(target.screen!, target.index, img?.complete ? img : null)
      map.needsUpdate = true
    }
    document.fonts?.ready.then(redraw)
    const src = target.screen?.photos?.[0]?.thumb ?? target.screen?.backdrop?.src
    if (src) {
      img = new Image()
      img.decoding = 'async'
      img.onload = redraw
      img.src = asset(src)
    }
    return () => { alive = false; if (img) img.onload = null }
  }, [map, target])

  useFrame((_, dt) => {
    if (!screen.current) return
    const k = targetGlow(target.index)
    const c = screen.current.color
    c.setScalar(c.r + (k - c.r) * Math.min(1, dt * 8))
  })

  const yaw = Math.atan2(target.normal.x, target.normal.z)
  const top = PLATFORM_Y + COUNTER.height
  const tag = { target: target.index }

  return (
    <group position={[target.pos.x, 0, target.pos.z]} rotation-y={yaw} {...events}>
      {/* Stand: a foot on the counter and a slim post */}
      <mesh position={[0, top + 0.006, -0.06]} material={DARK_METAL}>
        <boxGeometry args={[0.16, 0.012, 0.12]} />
      </mesh>
      <mesh position={[0, top + TABLET.stand / 2, -0.08]} rotation-x={-0.25} material={DARK_METAL}>
        <boxGeometry args={[0.03, TABLET.stand + 0.04, 0.015]} />
      </mesh>
      <group position={[0, target.pos.y, 0]} rotation-x={-TABLET.tilt}>
        <mesh material={DARK_METAL} userData={tag}>
          <boxGeometry args={[TABLET.w + 0.03, TABLET.h + 0.03, 0.014]} />
        </mesh>
        <mesh position-z={0.0075} userData={tag}>
          <planeGeometry args={[TABLET.w, TABLET.h]} />
          <meshBasicMaterial ref={screen} map={map} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
