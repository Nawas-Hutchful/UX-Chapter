import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { BlendFunction, type ChromaticAberrationEffect } from 'postprocessing'
import * as THREE from 'three'
import { useWrap } from '../state/store'
import { rig } from './rig'

/** Bloom, grain and vignette throughout; chromatic aberration only while the camera is rushing. */
export function Effects() {
  const ca = useRef<ChromaticAberrationEffect>(null)
  const offset = useRef(new THREE.Vector2(0, 0))
  const high = useWrap((s) => s.quality === 'high')

  useFrame(() => {
    const k = rig.introFx * Math.min(rig.speed / 28, 1) * 0.004
    offset.current.set(k, k * 0.6)
    if (ca.current) ca.current.offset = offset.current
  })

  return (
    <EffectComposer multisampling={high ? 4 : 0}>
      <Bloom intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
      <ChromaticAberration ref={ca} offset={offset.current} radialModulation modulationOffset={0.2} />
      <Noise opacity={0.16} blendFunction={BlendFunction.OVERLAY} />
      <Vignette offset={0.25} darkness={0.8} />
    </EffectComposer>
  )
}
