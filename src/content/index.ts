import raw from './wrap-2026.json'

export interface Stat { value: number; suffix: string; label: string; context: string }
export interface Station {
  id: string
  month: string
  theme: string
  color: string
  object: string
  stat: Stat
  photo: string | null
}
/** A tablet on the memory-lab counter: one memory each. */
export interface Screen {
  id: string
  month: string
  theme: string
  color: string
  stat: Stat
  photo: string | null
  alt: string
}
export interface Memory { src: string; alt: string }
export interface DoorText { small: string; large: string }
export interface WrapContent {
  year: number
  chapterName: string
  door: { entry: DoorText; exit: DoorText }
  hint: string
  ui: Record<'loading' | 'skipIntro' | 'replayIntro' | 'doorLabel' | 'walkHint' | 'facingHint' | 'openMemory' | 'back' | 'close' | 'hallwayNav' | 'useExit' | 'yearLabel' | 'replay', string>
  memories: Memory[]
  stations: Station[]
  screens: Screen[]
  display: { title: string; subtitle: string; label: string }
  credits: string[]
}

export const content = raw as WrapContent

/** Resolve a public asset path against Vite's base (`/UX-Chapter/` on Pages). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
