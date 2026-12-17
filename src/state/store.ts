import { create } from 'zustand'

/**
 * The scene state machine (SPEC.md section 8). Scroll and clicks only do what the current
 * phase allows. `hallway` = walking the hall; `facing` = stepped up to a screen;
 * `card` = its memory is open; `exiting` → `end` = walking out through the exit.
 */
/** Rendering quality: 'low' drops the floor reflections, antialiasing and pixel ratio. */
export type Quality = 'high' | 'low'

/** Start low on phones, tablets and small machines; the frame-rate monitor can still lower it later. */
function initialQuality(): Quality {
  if (typeof navigator === 'undefined') return 'high'
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  return coarse || memory <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 'low' : 'high'
}

export type Phase =
  | 'loading' | 'intro' | 'doorClosed' | 'doorOpening' | 'doorClosing'
  | 'hallway' | 'facing' | 'card' | 'returning' | 'exiting' | 'end'

interface WrapState {
  phase: Phase
  /** Bumped on every (re)play so the intro director rebuilds its timeline. */
  introRun: number
  skipRequested: boolean
  assetsReady: boolean
  /** The screen being faced (or whose card is open), or −1. */
  activeTarget: number
  /** The screen nearest the camera while walking, for the nav. */
  nearTarget: number
  /** Whether you are close enough to the exit to use it. */
  nearExit: boolean
  quality: Quality
  setQuality: (q: Quality) => void
  setAssetsReady: () => void
  startIntro: () => void
  requestSkip: () => void
  finishIntro: () => void
  openDoor: () => void
  /** Walk back out of the hall and let the door swing shut. */
  closeDoor: () => void
  /** The door has shut behind you: back to the hero view. */
  doorShut: () => void
  enterHallway: () => void
  /** Step up to a screen; doing it again on the same screen opens its card. */
  faceTarget: (i: number) => void
  openCard: () => void
  closeCard: () => void
  leaveTarget: () => void
  setNearTarget: (i: number) => void
  setNearExit: (near: boolean) => void
  useExit: () => void
  exitDone: () => void
  /** Back to the closed door after the end screen (the intro does not play again). */
  replay: () => void
}

export const useWrap = create<WrapState>((set, get) => ({
  phase: 'loading',
  introRun: 0,
  skipRequested: false,
  assetsReady: false,
  activeTarget: -1,
  nearTarget: -1,
  nearExit: false,
  quality: initialQuality(),
  setQuality: (quality) => { if (get().quality !== quality) set({ quality }) },
  setAssetsReady: () => set({ assetsReady: true }),
  startIntro: () => set((s) => ({ phase: 'intro', introRun: s.introRun + 1, skipRequested: false, activeTarget: -1, nearExit: false })),
  requestSkip: () => set({ skipRequested: true }),
  finishIntro: () => set({ phase: 'doorClosed', skipRequested: false }),
  openDoor: () => { if (get().phase === 'doorClosed') set({ phase: 'doorOpening' }) },
  closeDoor: () => { if (get().phase === 'hallway') set({ phase: 'doorClosing', nearTarget: -1, nearExit: false }) },
  doorShut: () => set({ phase: 'doorClosed', activeTarget: -1 }),
  enterHallway: () => set({ phase: 'hallway', activeTarget: -1 }),
  faceTarget: (i) => {
    const { phase, activeTarget } = get()
    if (phase === 'facing' && activeTarget === i) { set({ phase: 'card' }); return }
    if (phase === 'hallway' || phase === 'facing' || phase === 'returning') set({ phase: 'facing', activeTarget: i, nearExit: false })
  },
  openCard: () => { if (get().phase === 'facing') set({ phase: 'card' }) },
  closeCard: () => { if (get().phase === 'card') set({ phase: 'facing' }) },
  leaveTarget: () => { if (get().phase === 'facing') set({ phase: 'returning' }) },
  setNearTarget: (i) => { if (get().nearTarget !== i) set({ nearTarget: i }) },
  setNearExit: (near) => { if (get().nearExit !== near) set({ nearExit: near }) },
  useExit: () => { if (get().phase === 'hallway') set({ phase: 'exiting', nearExit: false, nearTarget: -1 }) },
  exitDone: () => { if (get().phase === 'exiting') set({ phase: 'end' }) },
  replay: () => { if (get().phase === 'end') set({ phase: 'doorClosed', activeTarget: -1, nearTarget: -1 }) },
}))
