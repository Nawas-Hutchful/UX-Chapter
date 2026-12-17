import { Suspense, useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { useWrap } from '../state/store'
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

export function Experience() {
  const quality = useWrap((s) => s.quality)
  const setQuality = useWrap((s) => s.setQuality)
  return (
    <Canvas
      className="scene"
      dpr={quality === 'high' ? [1, 1.5] : 1}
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
      <PerformanceMonitor flipflops={2} onDecline={() => setQuality('low')} onFallback={() => setQuality('low')} />
      <RenderOnlyWhenNeeded />
      <CameraRig />
      <IntroDirector />
      <JourneyDirector />
    </Canvas>
  )
}
