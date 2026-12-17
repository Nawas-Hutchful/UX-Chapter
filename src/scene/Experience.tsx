import { Suspense, useEffect, useState } from 'react'
import { Canvas, events, useThree, type RootState } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { useWrap } from '../state/store'
import { isLocked } from '../lib/pointerLock'
import { CAMERA } from './layout'
import { Room } from './Room'
import { Door } from './Door/Door'
import { Hall } from './Hall/Hall'
import { JourneyDirector } from './JourneyDirector'
import { MemoryFrames } from './Intro/MemoryFrames'
import { SpeedStreaks } from './Intro/SpeedStreaks'
import { IntroDirector } from './Intro/IntroDirector'
import { CameraRig } from './CameraRig'
import { Effects } from './Effects'

/**
 * Runs once everything inside Suspense has loaded. Compiles every shader and uploads every
 * texture up front (the hall is hidden behind the wall at rest), so the rewind never
 * stutters on its first pass, then lets the loader hand over.
 */
function Ready() {
  const setAssetsReady = useWrap((s) => s.setAssetsReady)
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    gl.compile(scene, camera)
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material
      for (const mat of Array.isArray(m) ? m : m ? [m] : []) {
        const map = (mat as THREE.MeshBasicMaterial).map
        if (map) gl.initTexture(map)
      }
    })
    setAssetsReady()
  }, [gl, scene, camera, setAssetsReady])
  return null
}

/**
 * Nothing moves while a memory card or the end screen covers the scene, so stop redrawing it
 * until they close (saves the GPU, and the battery, while people read).
 */
function RenderOnlyWhenNeeded() {
  const setFrameloop = useThree((s) => s.setFrameloop)
  const still = useWrap((s) => s.phase === 'card' || s.phase === 'end')
  useEffect(() => setFrameloop(still ? 'demand' : 'always'), [still, setFrameloop])
  return null
}

/** Most pixels to draw per frame, by quality: enough for a sharp phone screen at 2×. */
const PIXEL_BUDGET = { high: 5.2e6, low: 2.4e6 }
const MAX_DPR = 2

/**
 * Render at the screen's real pixel density (sharp on phones and retina screens), but
 * within a pixel budget, so a big high-density monitor doesn't draw four times the pixels.
 */
function usePixelRatio(budget: number) {
  const pick = () => {
    const css = Math.max(1, window.innerWidth * window.innerHeight)
    return Math.max(1, Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(budget / css)))
  }
  const [dpr, setDpr] = useState(pick)
  useEffect(() => {
    const update = () => setDpr(pick())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [budget])
  return dpr
}

/**
 * Hover and clicks on the screens: with a mouse in the hall, from the crosshair in the middle of
 * the view (moving the mouse turns the view, so the cursor itself can't be used to point); with a
 * finger, from where you tap; anywhere else, from the pointer as usual.
 */
const MOUSE_AIM = new Set(['hallway', 'facing', 'returning'])
const aimEvents: typeof events = (store) => ({
  ...events(store),
  compute(event: { offsetX: number; offsetY: number; pointerType?: string }, state: RootState) {
    const mouse = !event.pointerType || event.pointerType === 'mouse'
    if (isLocked() || (mouse && MOUSE_AIM.has(useWrap.getState().phase))) state.pointer.set(0, 0)
    else state.pointer.set((event.offsetX / state.size.width) * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1)
    state.raycaster.setFromCamera(state.pointer, state.camera)
  },
})

export function Experience() {
  const quality = useWrap((s) => s.quality)
  const setQuality = useWrap((s) => s.setQuality)
  // If even low quality struggles, trade some sharpness for frame rate, a step at a time.
  const [scale, setScale] = useState(1)
  const dpr = usePixelRatio(PIXEL_BUDGET[quality] * scale)
  const decline = () => {
    if (useWrap.getState().quality === 'high') setQuality('low')
    else setScale((s) => Math.max(0.45, s * 0.7))
  }
  return (
    <Canvas
      className="scene"
      dpr={dpr}
      events={aimEvents}
      camera={{ fov: CAMERA.fov, near: 0.05, far: 80, position: [0, CAMERA.y, CAMERA.restZ] }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}
      aria-hidden="true"
    >
      <color attach="background" args={['#0B0A09']} />
      <fog attach="fog" args={['#0B0A09', 20, 48]} />
      <Suspense fallback={null}>
        <Room />
        <Door />
        <Hall />
        <MemoryFrames />
        <SpeedStreaks />
        <Effects />
        <Ready />
      </Suspense>
      {/* Drop to low quality if the frame rate keeps sagging. */}
      <PerformanceMonitor flipflops={3} onDecline={decline} onFallback={() => setQuality('low')} />
      <RenderOnlyWhenNeeded />
      <CameraRig />
      <IntroDirector />
      <JourneyDirector />
    </Canvas>
  )
}
