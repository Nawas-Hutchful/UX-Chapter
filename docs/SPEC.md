# UX Chapter — 2026 Wrap · Build Spec

> **For Claude Code:** this is the source of truth for the experience. Build it milestone by milestone (section 10), check each milestone in the browser before moving on, and keep every number, name and photo in the content file (section 7), never hard-coded.

---

## 1. The idea in one paragraph

A single-page, scroll-driven 3D website that wraps up the UX Chapter's year. It opens with a fast **memory rewind**: moments from the year flash past as the camera flies backward out of a doorway. Then a **carved wooden door** slams shut in front of you, engraved with *UX CHAPTER · 2026 WRAP*. You open the door and step into a **colorful designer's hallway**. Scrolling walks you down it, month by month. Along the way, objects you can click show the year's stats (meetings held, projects shipped and so on). At the end of the hallway, a second door closes in front of you: *SEE YOU IN 2027*.

**Feeling:** warm and quiet outside, a burst of color inside. Stepping through the door is stepping into the year.

---

## 2. Assumptions (the owner can change these)

| # | Assumption |
|---|---|
| A1 | The journey covers **January–December 2026**. The original brief said "2020 and 2026"; we read that as the 2026 year. |
| A2 | All stats in this doc are **placeholders** until real numbers go into the content file. |
| A3 | **Desktop first**, and it must also work well on phones (touch scroll, tap objects). |
| A4 | It ships as a **static site on GitHub Pages** from this repo. |
| A5 | **This repo is public.** Put only photos and numbers the team has agreed to make public in it. |
| A6 | Sound is **off by default** and can be turned on with a toggle. |

---

## 3. Experience flow (storyboard)

| Scene | What the visitor sees | Trigger | Length |
|---|---|---|---|
| 0. Loader | Black screen, a thin progress line, "Rewinding 2026…" | Page load | until the intro assets are ready |
| 1. Memory rewind | The camera flies backward through the hallway as memories flash past, then exits through a doorway | Auto | ≤ 6 s (skippable) |
| 2. Closed door (hero) | Dark room, carved door in the center, "UX CHAPTER / 2026 WRAP" | The door slams shut at the end of scene 1 | Waits for the visitor |
| 3. Door opens | The handle turns, the door swings inward, color floods out, the camera moves through | Click the door, press Enter/Space, or scroll | ~1.6 s |
| 4. The hall | Walking freely around the exhibition hall in first person, up to the shelf of memory screens and the wall display | Keys (WASD / arrows), mouse to look, touch stick | Visitor's pace |
| 5. The exit | Walking out through the exit doorway: the screen fades to black, then "UX CHAPTER / SEE YOU IN 2027" | Walking through the exit | ~2 s, then rests |

### Scene 1 — Memory rewind (hero intro)

- It starts in black. The camera begins **deep in the hallway (December)** and flies **backward toward the entrance (January)**, as if rewinding the year.
- **Memory frames** stream past on both sides: team photos, work screenshots, sticky notes, design frames, workshop moments. Each frame:
  - is on screen for **80–150 ms**,
  - gets an **exposure flash** (it brightens and blooms, then fades),
  - has film grain, a slight chromatic aberration and speed-streak motion blur.
- **Pacing:** it starts very fast and slows with an `expo.out` ease as the camera backs out through an **open door frame**.
- The camera ends **outside the doorway, facing it**. The door then **swings shut** (~1.2 s, a small overshoot and settle, an optional soft "thud") and the last glow leaks from the gap and dies.
- A **Skip intro** button sits at top right from the first frame. The intro plays once per session (`sessionStorage`), and a "Replay intro" link sits in the footer.
- **Photosensitivity (must-have, WCAG 2.3.1):** no more than **3 flashes per second** across the whole screen. Flashes stay inside the frames, not full-screen white. Any full-screen bloom peaks at about 60% opacity.
- **`prefers-reduced-motion`:** replace the rewind with a gentle 1.5 s crossfade of 4–5 photos, then show the closed door.

### Scene 2 — The closed door (hero)

- A **dark room**: near-black walls with a faint plaster texture and a polished floor with soft reflections.
- The **door is centered** and takes up about 65–70% of the viewport height on desktop. It looks like inspiration image 1:
  - warm **walnut/teak wood** with real grain,
  - **flowing carved grooves** sweeping down the right side,
  - a **matte black lever handle**, a slim frame and casing.
- **Two wall sconces** stand either side, throwing warm light up and down (inspiration 1). Faint **dust particles** drift in the beams.
- **Carved text** is engraved (recessed) into the wood, not printed on it:
  - small line, top: `UX CHAPTER` (wide letter-spacing)
  - large line: `2026 WRAP`
  - The insides of the letters are darker, the upper edges are in shadow, and the lower edges catch the sconce light. The lighting must match the scene's lights.
- **Hint** below the door: *"Scroll or click the door to step inside"*, with a small animated scroll cue.
- **Hover:** the handle dips a few degrees, the cursor becomes a pointer, and a **thin line of colored light leaks** around the door edges (the hallway colors behind it).
- The door is a focusable button (`role="button"`, `aria-label="Open the door to the 2026 wrap"`).

### Scene 3 — Opening the door

- **Trigger:** clicking the door or handle, Enter/Space while it has focus, or the first scroll or swipe.
- **Sequence:** the handle turns (200 ms) → the door swings **inward on its hinge** (~1.4 s, `power2.inOut`) → **colored light floods** the dark room → the camera **moves through the doorway** into the hallway.
- The move must be **continuous**: one 3D scene, no page cut. The recommended way is to render the hallway behind the door in the same scene, or to use drei's `MeshPortalMaterial` on the door opening and blend into it.
- When the camera reaches the hall, **the visitor takes over**: from here they walk freely (scene 4).

### Scene 4 — The hall (free walk)

> **Changed:** the hall is now walked freely in first person instead of along a scroll path. This section's
> first part describes the controls; the original hallway art direction below it is kept for reference.

- **Walking:** W / ↑ forward, S / ↓ back, A / ← and D / → step sideways. The scroll wheel steps forward and back.
  On touch screens a thumb stick in the bottom-left corner does the same.
- **Looking (mouse):** first-person mouse look from the moment you are in the hall: moving the mouse over the
  scene turns the camera all the way round (360°) and up and down (stopping short of straight up or down), with no
  button held and no click needed first. Over the scene the cursor is hidden and a crosshair in the middle of the
  view does the aiming; it turns into a hand over anything you can click. Any click on the scene (or opening the door
  with a click or key, closing a memory with a click, or the shelf and nav buttons) also captures the mouse (pointer
  lock), so it keeps turning with no screen edge in the way. Esc gives the mouse back; opening a memory card gives it
  back too. Every clickable control on the page shows a hand cursor.
- **Looking (touch):** drag with one finger anywhere on the scene.
- **Bumping into things:** walls, the memory-lab counter, the display table and the lounge furniture block you. The
  raised platform in front of the memory lab is a step up.
- **The shelf:** click (with the crosshair) or tap a memory screen (or pick it in the nav) to walk up to it. At the shelf you can still turn
  up to 90° each way (half way round) to look along it, and move along it with A / D or ← / → (W / S step closer or
  back; the stick on touch). The screen in front of you becomes the current one. Click it again, press Enter on
  "Open memory", or click "Open memory" to open its card. Esc or "Back to the room" steps you back into the room
  (with the mouse captured, the Esc that gives the mouse back also steps you back).
- **Leaving:** there is no exit button. Walking through the exit doorway at the back of the hall ends the visit
  (scene 5). Walking back out through the front door closes it behind you (scene 2).
- **The crew:** four full-body 3D people made with Zuri (zuri.brightkumedzro.com, MIT), all with oval faces: two
  masculine and two feminine, with buzz cut, fade, afro and high top hair, in a T-shirt, hoodie, V-neck and kente, two
  with glasses. Three sit in the lounge chairs and one, the host in kente, stands by the year-at-a-glance screen.
  They are baked once into `public/models/crew/*.glb` (seated ones bent into a sitting pose, vertex data quantized),
  load after the intro, and are left out quietly if they fail to load. Walking in pops a speech bubble over one of
  the seated crew ("Hi, welcome to the UX Chapter wrap room." from `crew.greeting` in the content file) for a few
  seconds, and again whenever you come close. With reduced motion the bubble appears without its pop and the host
  stays still.
- **Music:** background music (`music.src` in the content file) starts as the door opens (a click or key press,
  so the browser allows sound; after a scroll it starts on the next click or key), fades in, and loops for as long as
  you stay in the hall, cards included. Leaving through the exit or back out of the front door fades it out; coming
  back in starts it again from the top. A speaker button in the top-right corner, or the M key, switches it off and on, and the
  choice is remembered. The music pauses while the tab is hidden.
- **Nav:** a row of dots along the bottom names every screen and walks you to it (keyboard and screen-reader access).

#### Original hallway art direction (reference)

- **Look:** inspiration image 2. A long tunnel of **colorful concentric arches**, a **glossy reflective floor**, and **round portal windows** in both side walls with small, lit "rooms" behind them. It is a creative space: framed artwork, design tools, sketches.
- **Scroll means walking.** Scroll progress maps to the camera's position along a path down the hallway, with damping so it glides. A very slight sway is allowed. No head-bob.
- The hallway is split into **12 stations, one per month** (section 5). At each station:
  - the **arch colors** shift to that station's color,
  - a **month label** is painted on the floor or an arch (`JAN`, `FEB`…),
  - an **interactive object** floats in the path or sits in a portal room.
- **Objects:**
  - idle animation: a slow bob and rotation, plus a soft **pulsing ring** that says "click me",
  - hover/focus: scale 1.05 and a small label tooltip,
  - click/tap/Enter: the camera **eases slightly toward the object** and a **stat card** opens.
- **Stat card** (an HTML overlay above the canvas):
  - a big number that **counts up** (≈1 s), a label, one line of context, an optional photo,
  - closes with ✕, Esc, or a click outside. **Scroll is locked while it is open** and resumes where the visitor left off,
  - focus moves into the card and returns to the object when it closes.
- **Progress timeline:** a thin `JAN · FEB · … · DEC` bar along the bottom with the current month highlighted. Clicking a month **glides** to that station.
- An **ambient sound toggle** (off by default) sits at top right.

### Scene 5 — The exit

> **Changed:** you leave by walking through the exit doorway at the back of the hall. The screen fades to black and
> the sign-off below shows, with **Replay the year**. The door-closing version below is kept for reference.

#### Original exit door (reference)

- At the end of the hallway stands a **second door, matching the first** (the same wood and carving style).
- When scroll reaches ~95%, the camera stops in front of it, **the hallway lights dim behind you**, and the door **swings shut** with the same thud.
- **Carved text:** small `UX CHAPTER`, large `SEE YOU IN 2027`.
- Below it:
  - **Replay the year**: glides back to the start and shows the closed entrance door again (the intro does not replay),
  - optional **credits** (who built it, the chapter members) and a **share/copy link** button.
- **Scrolling back up** reopens the door and walks you back down the hallway (the animation reverses smoothly).

---

## 4. Visual design

### Mood

| Zone | Mood | Light |
|---|---|---|
| Outside (scenes 1, 2, 5) | Warm, quiet, premium, nearly black | Two warm sconces (~2700 K), soft shadows |
| Hallway (scene 4) | Bold, playful, saturated, alive | Emissive arches, colored bounce light on the glossy floor |

### Color tokens (starting point)

```
--bg-void:      #0B0A09   /* outside room */
--wall-dark:    #17130F
--wood-base:    #8A4B22   /* walnut/teak mid-tone */
--wood-deep:    #4E2A12   /* inside the carving */
--sconce-warm:  #FFC98A
--hall-red:     #FF3B30
--hall-orange:  #FF8A00
--hall-yellow:  #FFD400
--hall-green:   #2BD96B
--hall-teal:    #12C2E9
--hall-blue:    #3A6BFF
--hall-purple:  #8E44FF
--hall-pink:    #FF4FB6
--ui-text:      #F5EFE6
--ui-muted:     #A89F94
```

Give each month one main hallway color, moving through the spectrum from January to December.

### Type (Google Fonts, open license)

- **Carved door text:** a strong serif with classic proportions, e.g. *Cinzel* or *Cormorant SC*. It must survive being engraved: no hairline strokes.
- **UI and stat cards:** a clean geometric sans, e.g. *Space Grotesk* or *Inter*. Stat numbers are tabular and very large (clamp 64–140 px).

### Materials and effects

- **Wood:** CC0 PBR textures (albedo, normal, roughness) from ambientCG or Poly Haven, at most 2K, KTX2-compressed.
- **Carving** (both the text and the flowing grooves) is done with a **height/normal map**:
  - Draw the text and groove shapes into a canvas → blur it a little → turn it into a normal map → apply it to the door with the wood. The insides of the letters are also slightly darker and rougher.
  - If that doesn't hold up close, fall back to a `Text3D` shape set slightly into the door surface, with a darker inner material.
- **Post-processing** (`@react-three/postprocessing`): bloom (strong in the hallway, soft outside), vignette, and fine noise/grain throughout. Chromatic aberration only during the intro.
- **Floor:** drei `MeshReflectorMaterial` for the glossy hallway floor (use a cheaper material on low-power devices).

---

## 5. Stations and interactive objects

One station per month. The objects are **generic shapes we build ourselves**: no company logos or trademarked icons. All the numbers below are placeholders.

| # | Month | Theme | Object (in the hallway) | Example stat |
|---|---|---|---|---|
| 1 | JAN | Kickoff | Big desk calendar with Jan 1 circled | 48 chapter meetings held this year |
| 2 | FEB | Research | Magnifying glass over a sticky-note cluster | 36 user interviews |
| 3 | MAR | Critique | Giant pointer cursor with a comment bubble | 64 design critiques |
| 4 | APR | Shipping | Laptop and phone mockup stack | 12 projects shipped |
| 5 | MAY | Design system | Building blocks snapping together | 140 components built |
| 6 | JUN | Learning | Stack of books with a graduation cap | 18 workshops and talks |
| 7 | JUL | People | Circle of chairs / avatar badges | 6 new members welcomed |
| 8 | AUG | Collaboration | Tangle of colored threads joined by a knot | 9 teams partnered with |
| 9 | SEP | Fuel | Coffee mug with rising steam | 1,200 cups of coffee (fun stat) |
| 10 | OCT | Craft | Fan of color swatches | 300 design files touched |
| 11 | NOV | Wins | Trophy with confetti | 5 awards and shout-outs |
| 12 | DEC | Highlights | Polaroid wall | Gallery of the year's top moments |

The December station opens a **gallery card** (a swipeable set of photos with captions) instead of a single number.

Station themes, objects and stats all come from the content file, so the owner can swap any of them without touching code.

---

## 6. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Build | **Vite + React + TypeScript** | Fast, static output for GitHub Pages |
| 3D | **three**, **@react-three/fiber**, **@react-three/drei** | `ScrollControls`, `MeshPortalMaterial`, `MeshReflectorMaterial`, `Text3D`, `useTexture`, `PerformanceMonitor` |
| Post-FX | **@react-three/postprocessing** | Bloom, vignette, noise, chromatic aberration |
| Timed sequences | **GSAP** | Intro rewind, door swings, count-ups |
| Scroll | drei **`ScrollControls`** drives the hallway camera | One scroll source of truth. Don't add a second smooth-scroll library on top. |
| UI overlay | React + CSS modules (or Framer Motion for the card) | Stat cards, timeline, buttons |
| Audio (optional) | **howler** | Door thud, ambient hum, muted by default |
| Deploy | GitHub Actions → **GitHub Pages** | Set `base: '/UX-Chapter/'` in `vite.config.ts` |

### Performance targets

- 60 fps on a mid-range laptop and ≥ 30 fps on a recent phone.
- Clamp the device pixel ratio to `[1, 1.5]`. Keep textures at 2K or less and KTX2-compressed. Compress meshes with Draco or meshopt.
- **Load in two stages:** the intro and door assets first, then the hallway assets while the intro plays.
- Use drei's `PerformanceMonitor` to step down quality when needed: turn off the reflector floor, then bloom, then particles.
- Initial JS should be ≤ ~600 KB gzipped, with the stat-card and gallery code lazy-loaded.

---

## 7. Content and data

Everything editable lives in **`src/content/wrap-2026.json`**. No copy is hard-coded in components.

```json
{
  "year": 2026,
  "chapterName": "UX Chapter",
  "door": { "entry": { "small": "UX CHAPTER", "large": "2026 WRAP" },
            "exit":  { "small": "UX CHAPTER", "large": "SEE YOU IN 2027" } },
  "hint": "Scroll or click the door to step inside",
  "memories": [
    { "src": "/memories/kickoff.jpg", "alt": "Team at the January kickoff" }
  ],
  "stations": [
    {
      "id": "jan",
      "month": "JAN",
      "theme": "Kickoff",
      "color": "#FF3B30",
      "object": "calendar",
      "stat": { "value": 48, "suffix": "", "label": "Chapter meetings held", "context": "Every other Tuesday, without fail." },
      "photo": null
    }
  ],
  "credits": ["Built by the UX Chapter"]
}
```

- Memory photos go in `public/memories/`: ~20–40 images, 1200 px on the long edge, WebP. Every one needs `alt` text.
- `object` is a key into a registry of object components (`calendar`, `magnifier`, `cursor`, `devices`, `blocks`, `books`, `chairs`, `threads`, `mug`, `swatches`, `trophy`, `polaroids`).

---

## 8. Project structure

```
src/
  app/App.tsx               # canvas + overlay layout, scene state machine
  content/wrap-2026.json
  scene/
    Experience.tsx          # <Canvas>, lights, post-fx, PerformanceMonitor
    Intro/MemoryRewind.tsx
    Door/Door.tsx           # shared by entry + exit (props: text, side)
    Door/carving.ts         # text/groove → height/normal map
    Hallway/Hallway.tsx     # arches, floor, portal windows
    Hallway/Station.tsx
    Hallway/objects/*.tsx   # one file per object type
    camera/useJourneyCamera.ts
  ui/
    StatCard.tsx
    Gallery.tsx
    Timeline.tsx
    SkipIntro.tsx
    SoundToggle.tsx
    AccessibleWrap.tsx      # plain HTML version of all content
  state/store.ts            # zustand: phase, activeStation, cardOpen, sound
public/
  memories/  textures/  models/  audio/
docs/
  SPEC.md
  inspiration/
```

**The scene state machine** (`phase`): `loading → intro → doorClosed → doorOpening → hallway ⇄ facing ⇄ card`, `facing → returning → hallway`, `hallway → exiting → end` (walking through the exit) and `hallway → doorClosing → doorClosed` (walking back out through the door). Input only does what the current phase allows.

---

## 9. Accessibility

- **Photosensitivity:** follow the flash rules in scene 1. This is not optional.
- **Reduced motion:** honor `prefers-reduced-motion`. Use the short crossfade intro, fades instead of camera swoops, and no particles. Walking is under the visitor's own control; automatic camera moves (to the shelf, back, through the exit) become instant.
- **Keyboard:** the hall can be walked with WASD or the arrow keys. Tab reaches the door, then the nav of every screen. Enter/Space activates. Esc closes the card, and steps back from the shelf. Focus is trapped while the card is open.
- **Screen readers and no-WebGL:** `AccessibleWrap` gives the same story as plain, semantic HTML: headings, the stats as a list, the gallery with alt text. Link to it with a visible "View as text" link. It is also the fallback when WebGL isn't available.
- **Contrast:** UI text meets WCAG AA against its background.
- **Sound** never plays without the visitor turning it on.

---

## 10. Build plan (milestones)

Finish each milestone and check it in the browser before starting the next. Use simple graybox geometry first and polish later.

1. **Scaffold and deploy:** Vite + React + TS, R3F canvas and the GitHub Pages workflow. A "hello door" box is live on Pages.
2. **Hero door:** the dark room, sconces and wood door with **carved text and grooves**. Tune the lighting until the carving reads as real. Add the hover light-leak and hint.
3. **Door opening and graybox hallway:** the open animation, a continuous move into a gray hallway, and scroll driving the camera.
4. **Stations and cards:** the 12 stations from JSON, placeholder objects, stat cards with count-up, the timeline and scroll lock.
5. **Hallway art pass:** colored arches, portal rooms, the reflective floor and the final object models.
6. **Memory rewind intro:** the flashing frames, backward camera flight, door slam, skip/replay, and the reduced-motion version.
7. **Exit door:** dim and close, "SEE YOU IN 2027", replay, and reverse-on-scroll-up.
8. **Polish:** post-FX, optional sound, mobile and touch, the accessibility checklist, performance tiers and the no-WebGL fallback.
9. **Ship:** final content, OG image and meta tags, deploy.

---

## 11. Acceptance checklist

- [ ] The intro runs ≤ 6 s, can be skipped, plays once per session, and never exceeds 3 flashes per second.
- [ ] Up close, the door's carved text reads as **engraved into wood**, not printed or floating.
- [ ] Click, Enter/Space and scroll all open the door, and the move into the hallway has no visible cut.
- [ ] Scrolling glides through all 12 stations. The timeline shows and jumps to the current month.
- [ ] Every object can be reached by mouse, touch and keyboard, and opens the right card from JSON.
- [ ] Scroll is locked while a card is open and resumes at the same place after it closes.
- [ ] The exit door closes with "SEE YOU IN 2027", and replay returns to the entrance door.
- [ ] The reduced-motion and no-WebGL versions tell the full story.
- [ ] ≥ 30 fps on a recent phone and 60 fps on a mid-range laptop. No console errors.
- [ ] All copy, numbers and photos come from `wrap-2026.json`.
- [ ] Live on GitHub Pages.

---

## 12. Inspiration

### Images in this repo

**[`inspiration/01-carved-wood-door.webp`](inspiration/01-carved-wood-door.webp): the door**

![Carved wooden door](inspiration/01-carved-wood-door.webp)

What to take from it:
- the warm, rich walnut/teak tone and visible grain,
- the **flowing carved grooves** sweeping down the door, which match the "memory flow" idea (they could even subtly echo the shape of the rewind path),
- the **matte black lever handle**, simple frame and casing,
- the **two wall sconces** with up/down light cones on a warm plaster wall. Make our room much darker, so the door and the light are the stars.

**[`inspiration/02-rainbow-portal-hallway.webp`](inspiration/02-rainbow-portal-hallway.webp): the hallway**

![Rainbow portal hallway](inspiration/02-rainbow-portal-hallway.webp)

What to take from it:
- the **concentric rainbow arches** pulling the eye toward a vanishing point (perfect for "walking through the year"),
- the **glossy floor** reflecting every color,
- the **round portal windows** in the side walls with small furnished rooms behind them, which become our station "rooms",
- the glowing light at the far end of the tunnel, which becomes the **exit door** waiting at December.

### Other references (study the technique, don't copy the content)

- **Spotify Wrapped:** the year-in-review story format, giant counting numbers and one fact per moment.
- **Bruno Simon's portfolio (bruno-simon.com):** playful, explorable 3D that still loads fast on the web.
- **Apple product pages:** scroll-driven 3D sequences where scroll position maps precisely to the animation.
- **drei `MeshPortalMaterial` examples:** a door or frame as a window into another world, which is our door-into-hallway move.
- **Film flashback montages and VHS "rewind":** the visual language for the memory rewind (speed streaks, exposure pops, grain).

---

## 13. Open questions for the owner

1. **Real stats** for all 12 stations, plus any you want to add or swap.
2. **Memory photos** (20–40), with the team's OK to make them public (this repo is public).
3. Do you want **sound** (the door thud and ambient hum), or keep it silent?
4. Stations **per month** (as specified) or **per theme** (for example research, design, people, wins)?
5. Should **credits** name individual chapter members?
6. Any **brand colors or fonts** to use instead of the starting tokens?
