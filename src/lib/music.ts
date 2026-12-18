import { useEffect, useSyncExternalStore } from 'react'
import { asset, content } from '../content'
import { useWrap, type Phase } from '../state/store'

/**
 * Background music for the hall. It starts as the door opens, loops for as long as you stay in,
 * fades out as you leave (through the exit or back out the front door), and starts again from
 * the top the next time you come in. The visitor can switch it off; that choice is remembered.
 */

/** Phases that start the music, and phases that mean you have left the room. */
const ENTER: Phase = 'doorOpening'
const LEAVE = new Set<Phase>(['exiting', 'doorClosing', 'doorClosed', 'end', 'loading', 'intro'])
/** Fade lengths in seconds. */
const FADE_IN = 1.6
const FADE_OUT = 2.4
const MUTED_KEY = 'ux-wrap-music-off'
/** Where the music plays, so where it can be switched off and on (the button and the M key). */
export const MUSIC_PHASES = new Set<Phase>(['doorOpening', 'hallway', 'facing', 'card', 'returning'])

let audio: HTMLAudioElement | null = null
/** Whether you are in the room, so the music should be playing (unless switched off). */
let inRoom = false
let muted = readMuted()
let fade: number | undefined
const listeners = new Set<() => void>()
if (import.meta.env.DEV) Object.assign(window, { __music: () => audio && { paused: audio.paused, volume: audio.volume, time: audio.currentTime, loop: audio.loop, inRoom, muted } })

function readMuted() {
  try { return localStorage.getItem(MUTED_KEY) === '1' } catch { return false }
}

function element() {
  if (!audio) {
    audio = new Audio(asset(content.music.src))
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = 0
  }
  return audio
}

/** Ease the volume to `to` over `seconds`, then run `done`. Uses a timer so it still finishes in a background tab. */
function fadeTo(to: number, seconds: number, done?: () => void) {
  const a = element()
  window.clearInterval(fade)
  const from = a.volume
  const start = performance.now()
  fade = window.setInterval(() => {
    const t = Math.min(1, (performance.now() - start) / (seconds * 1000))
    a.volume = Math.max(0, Math.min(1, from + (to - from) * t))
    if (t >= 1) { window.clearInterval(fade); done?.() }
  }, 40)
}

/** Browsers only allow sound after a click or key press; if one is refused, try again on the next. */
function play() {
  const a = element()
  const attempt = a.play()
  if (!attempt) return
  attempt.then(
    // You may have left (or switched it off) while the track was starting.
    () => { if (inRoom && !muted) fadeTo(content.music.volume, FADE_IN); else fadeTo(0, 0.3, () => a.pause()) },
    () => {
      const retry = () => {
        window.removeEventListener('pointerdown', retry)
        window.removeEventListener('keydown', retry)
        if (inRoom && !muted) play()
      }
      window.addEventListener('pointerdown', retry, { once: true })
      window.addEventListener('keydown', retry, { once: true })
    },
  )
}

function enterRoom() {
  inRoom = true
  const a = element()
  window.clearInterval(fade)
  a.currentTime = 0
  a.volume = 0
  if (!muted) play()
}

function leaveRoom() {
  if (!inRoom) return
  inRoom = false
  const a = element()
  if (a.paused) return
  fadeTo(0, FADE_OUT, () => { if (!inRoom) a.pause() })
}

/** Switch the music off or back on. Remembered between visits. */
export function setMusicOff(off: boolean) {
  muted = off
  try { localStorage.setItem(MUTED_KEY, off ? '1' : '0') } catch { /* private mode: just this visit */ }
  const a = element()
  if (off) fadeTo(0, 0.35, () => a.pause())
  else if (inRoom) play()
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
/** Whether the visitor has switched the music off. */
export const useMusicOff = () => useSyncExternalStore(subscribe, () => muted, () => false)

/** Follow the journey: start on entering, fade out on leaving, and hush while the tab is hidden. */
export function useMusic() {
  useEffect(() => {
    const stop = useWrap.subscribe((s, prev) => {
      if (s.phase === prev.phase) return
      // Start fetching the track while the visitor is at the door, so it's ready when it opens.
      if (s.phase === 'doorClosed') element()
      if (s.phase === ENTER) enterRoom()
      else if (LEAVE.has(s.phase)) leaveRoom()
    })
    const onVisibility = () => {
      if (!audio || !inRoom || muted) return
      if (document.hidden) audio.pause()
      else play()
    }
    // M switches the music off and on, wherever the button is shown.
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'KeyM' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (!MUSIC_PHASES.has(useWrap.getState().phase)) return
      setMusicOff(!muted)
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('keydown', onKey)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('keydown', onKey)
      window.clearInterval(fade)
      audio?.pause()
    }
  }, [])
}
