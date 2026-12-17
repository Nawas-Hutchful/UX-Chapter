import { useRef, useState } from 'react'
import { controls } from '../scene/controls'

/** How far the knob travels from the center, in pixels: full speed at the rim. */
const REACH = 40

/**
 * Touch screens have no keys: a thumb stick in the bottom corner walks (up is forward,
 * sideways steps sideways), while dragging anywhere else on the scene looks around.
 */
export function TouchStick({ raised = false }: { raised?: boolean }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const base = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)

  const update = (e: React.PointerEvent) => {
    const r = base.current!.getBoundingClientRect()
    let x = e.clientX - (r.left + r.width / 2)
    let y = e.clientY - (r.top + r.height / 2)
    const len = Math.hypot(x, y)
    if (len > REACH) { x = (x / len) * REACH; y = (y / len) * REACH }
    setKnob({ x, y })
    controls.stickX = x / REACH
    controls.stickY = -y / REACH
  }
  const release = () => {
    pointer.current = null
    setKnob({ x: 0, y: 0 })
    controls.stickX = 0
    controls.stickY = 0
  }

  return (
    <div
      ref={base}
      className={`stick ${raised ? 'is-raised' : ''}`}
      aria-hidden="true"
      onPointerDown={(e) => {
        if (pointer.current !== null) return
        pointer.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        update(e)
      }}
      onPointerMove={(e) => { if (e.pointerId === pointer.current) update(e) }}
      onPointerUp={(e) => { if (e.pointerId === pointer.current) release() }}
      onPointerCancel={(e) => { if (e.pointerId === pointer.current) release() }}
    >
      <span className="stick__knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}
