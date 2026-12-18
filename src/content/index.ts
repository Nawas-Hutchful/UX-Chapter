import raw from './wrap-2026.json'

export interface Stat { value: number; suffix: string; label: string }
export interface Photo { src: string; thumb: string; alt: string }
export interface Point { label: string; text: string }
/** A screen on the memory-lab counter: one moment of the year each. */
export interface Screen {
  id: string
  /** Short name for the nav. */
  tag: string
  kicker: string
  title: string
  color: string
  body: string
  stat?: Stat
  quote?: string
  quoteBy?: string
  points?: Point[]
  photos?: Photo[]
  /** A full-bleed image behind the screen and at the top of its card. */
  backdrop?: { src: string; alt: string }
  /** One line to leave with, shown at the foot of the card. */
  takeaway?: string
  /** Describes the image drawn on the screen itself. */
  alt: string
}
export interface Memory { src: string; alt: string }
export interface DoorText { small: string; large: string }
export interface WrapContent {
  year: number
  chapterName: string
  door: { entry: DoorText; exit: DoorText }
  hint: string
  /** The door hint on touch screens. */
  hintTouch: string
  ui: Record<'loading' | 'skipIntro' | 'replayIntro' | 'doorLabel' | 'walkHint' | 'walkHintTouch' | 'facingHint' | 'openMemory' | 'back' | 'close' | 'hallwayNav' | 'yearLabel' | 'replay' | 'showPhoto' | 'shelfHint' | 'shelfHintFree' | 'shelfHintTouch' | 'lookPrompt' | 'takeaway' | 'soundOn' | 'soundOff', string>
  memories: Memory[]
  screens: Screen[]
  display: { title: string; subtitle: string; label: string }
  /** The people in the hall; the greeting pops up over one of them as you walk in. */
  crew: { greeting: string }
  /** Background music in the hall: a file under public/ and how loud it plays (0–1). */
  music: { src: string; volume: number }
  credits: string[]
}

export const content = raw as WrapContent

/** "01" … "09": a screen's number on the shelf. */
export const screenNumber = (i: number) => String(i + 1).padStart(2, '0')

/** Resolve a public asset path against Vite's base (`/UX-Chapter/` on Pages). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
