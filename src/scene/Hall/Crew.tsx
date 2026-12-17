import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { asset, content } from '../../content'
import { prefersReducedMotion } from '../../lib/useReducedMotion'
import { useWrap, type Phase } from '../../state/store'
import { CREW, LOUNGE } from '../layout'
import { rig } from '../rig'

const modelUrl = (name: string) => asset(`models/crew/${name}.glb`)

/** How long the greeting stays up after you walk in, and how close you come for it to show again. */
const GREETING_SECONDS = 7
const GREETING_NEAR = 2.6

/** A crew model: its root node carries what the generator measured (hip height, top of the head). */
function useCrewModel(name: string) {
  const { scene } = useGLTF(modelUrl(name))
  const info = (scene.getObjectByName(name)?.userData ?? {}) as { pivotY?: number; headTop?: number }
  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.frustumCulled = true
      // Nothing here needs to be clicked; let pointer rays pass straight through.
      m.raycast = () => {}
    })
  }, [scene])
  return { scene, pivotY: info.pivotY ?? 0.6, headTop: info.headTop ?? 0.9 }
}

/** Where a seated model goes: its hips on the chair's cushion, facing the way the chair does. */
function seatPose(chair: number, pivotY: number) {
  const c = LOUNGE.chairs[chair]
  return {
    position: new THREE.Vector3(c.x - Math.sin(c.yaw) * CREW.hipBack, pivotY, c.z - Math.cos(c.yaw) * CREW.hipBack),
    yaw: c.yaw,
  }
}

/** "Hi, welcome…": pops up over the greeter when you walk in, and again when you come close. */
function Greeting({ at }: { at: THREE.Vector3 }) {
  const [shown, setShown] = useState(false)
  const since = useRef(Infinity)
  useEffect(() => useWrap.subscribe((s, prev) => {
    if (s.phase === 'hallway' && prev.phase === 'doorOpening') since.current = 0
  }), [])
  useFrame((_, dt) => {
    const phase = useWrap.getState().phase
    since.current += dt
    const near = Math.hypot(rig.camX - at.x, rig.camZ - at.z) < GREETING_NEAR
    const show = phase === 'hallway' && (since.current < GREETING_SECONDS || near)
    if (show !== shown) setShown(show)
  })
  if (!shown) return null
  return (
    <Html position={at} center zIndexRange={[4, 0]} pointerEvents="none">
      <div className={`speech ${prefersReducedMotion() ? '' : 'is-animated'}`} role="status">
        {content.crew.greeting}
      </div>
    </Html>
  )
}

function Seated({ model, chair, greet }: { model: string; chair: number; greet: boolean }) {
  const { scene, pivotY, headTop } = useCrewModel(model)
  const pose = useMemo(() => seatPose(chair, pivotY), [chair, pivotY])
  const bubble = useMemo(() => pose.position.clone().add(new THREE.Vector3(0, headTop + 0.22, 0)), [pose, headTop])
  return (
    <>
      <primitive object={scene} position={pose.position} rotation-y={pose.yaw} />
      {greet && <Greeting at={bubble} />}
    </>
  )
}

function Host() {
  const { scene } = useCrewModel(CREW.host.model)
  const body = useRef<THREE.Group>(null)
  const still = useMemo(() => prefersReducedMotion(), [])
  // A slow, small turn on the spot, as if talking the room through the year.
  useFrame(({ clock }) => {
    if (!body.current || still) return
    body.current.rotation.y = CREW.host.yaw + 0.12 * Math.sin(clock.elapsedTime * 0.45)
  })
  return (
    <group ref={body} position={[CREW.host.x, 0, CREW.host.z]} rotation-y={CREW.host.yaw}>
      <primitive object={scene} />
    </group>
  )
}

/** If a model can't load, the hall carries on without the crew rather than failing as a whole. */
class Optional extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: unknown) { console.warn('The crew models did not load:', error) }
  render() { return this.state.failed ? null : this.props.children }
}

/** Behind the shut door (and after the end) nobody needs drawing. */
const OUT_OF_SIGHT = new Set<Phase>(['doorClosed', 'end'])
/** The models are a few MB, so they load once the intro is over rather than competing with it. */
const TOO_EARLY = new Set<Phase>(['loading', 'intro'])

/** The four people in the hall: three in the lounge chairs, one by the year-at-a-glance screen. */
export function Crew() {
  const root = useRef<THREE.Group>(null)
  const ready = useWrap((s) => !TOO_EARLY.has(s.phase))
  const [load, setLoad] = useState(ready)
  if (ready && !load) setLoad(true)
  useEffect(() => {
    const apply = (phase: Phase) => { if (root.current) root.current.visible = !OUT_OF_SIGHT.has(phase) }
    apply(useWrap.getState().phase)
    return useWrap.subscribe((s, prev) => { if (s.phase !== prev.phase) apply(s.phase) })
  }, [])
  return (
    <>
      {/* A soft warm light on the host, who stands away from the lounge spotlight. It stays on while the
          crew is hidden: changing the light count would make three.js recompile shaders mid-scene. */}
      <pointLight position={[CREW.host.x - 0.9, 2.3, CREW.host.z + 0.5]} color="#ffe2c2" intensity={4} distance={3.6} decay={1.4} />
      <group ref={root}>
      {load && (
        <Optional>
          <Suspense fallback={null}>
            {CREW.seated.map((s, i) => <Seated key={s.model} {...s} greet={i === CREW.greeter} />)}
            <Host />
          </Suspense>
        </Optional>
      )}
      </group>
    </>
  )
}
