# produceathon

A hackathon for music. Producers, singers, rappers and the "I've never opened a DAW" crowd get 24 hours to make a song, a snippet, or something that has no name yet.

This is the event's website: **Next.js** (App Router) + **React Three Fiber**, every sound synthesized live in the browser, no audio files and no 3D model downloads.

## Run it

You need **Node 20.9 or newer** (`node -v` to check).

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. Other scripts:

| Script              | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `npm run build`     | Production build into `.next/`                        |
| `npm start`         | Serve the production build (run `build` first)        |
| `npm run typecheck` | TypeScript check without emitting                     |

**Deploying:** import the repo on [Vercel](https://vercel.com/new) and click Deploy; there's nothing to configure. Every page is prerendered to static HTML, so any host that runs Next.js works too.

## What's on the site

| Where           | What it is                                                                                                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Hero**        | Floating toy instruments with mouse parallax. Every instrument is clickable and plays a sound; the vinyl starts the site-wide beat. A vibe switcher swaps the whole backdrop and lighting. |
| **Side A**      | "What is this?" as a 3D turntable. Each track on the tracklist is a part of the pitch; the tonearm moves to it.                                                                               |
| **Arrangement** | The schedule as a DAW arrangement view. Drag the playhead, click clips for details, or press play and watch the weekend roll by.                                                              |
| **Jam room**    | A working step sequencer. Drag sounds onto tracks, drop your own `.wav`, paint steps, mute/solo, change BPM and swing, share a link to your beat, or bounce it to an audio file.               |
| **Mixing desk** | Prize categories as channel strips. Push a fader to read about it.                                                                                                                             |
| **FAQ**         | Liner notes on cassettes.                                                                                                                                                                       |
| **/venue**      | A 3D diorama of the floor at Shopify Toronto: main stage, producer pods, vocal booths, lounge, fuel bar. Tap a pin and the camera flies there.                                                  |
| **/team**       | Short one-pager: who's behind it, track record, songs.                                                                                                                                          |
| **/apply**      | Build a "producer pass" on a physics lanyard you can fling around, download it, then continue to the real application form.                                                                   |
| **404**         | Track not found. Click the record.                                                                                                                                                              |

The beat started anywhere keeps playing across pages. The 3D scenes react to it: the kick drum bumps, guitar strings vibrate on plucks, the speaker cone pumps, the people in the venue bob their heads.

## Fill in your details

All the copy lives in `src/data/`. Search the project for `TODO` to find every placeholder.

| File                   | What to change                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/data/event.ts`    | **Dates** (`startsAt` drives the countdown), `applyUrl` (your Google Form / Tally / Luma), contact email, socials, stats, `venue.confirmed` |
| `src/data/team.ts`     | Your name, role, bio, photo (drop it in `public/` and set `photo: '/me.jpg'`), links, history, songs    |
| `src/data/schedule.ts` | The run sheet (hours are counted from midnight on day 1, so `33` = 9am day 2)                            |
| `src/data/prizes.ts`   | Prize categories                                                                                         |
| `src/data/faq.ts`      | FAQ answers                                                                                              |
| `src/data/venue.ts`    | Zone descriptions and the getting-there / accessibility cards                                            |
| `src/data/about.ts`    | The "Side A" tracklist pitch                                                                             |

**Songs on the team page:** give a song a `url` to link it, or an `embed` (a Spotify / SoundCloud / YouTube embed URL) to show a player instead of the cover card.

## The background idea: vibes

Instead of one fixed backdrop, the hero has a **vibe switcher** with four looks. Each one sets the gradient, the blobs, the title colour, the 3D lighting and the sparkle colour:

- **Golden hour:** warm peach, the default.
- **Midnight session:** deep indigo with neon rims.
- **Bubblegum:** pink and lilac pop.
- **Matcha:** soft green, sleepy Sunday.

Add or change vibes in `src/store/vibe.ts`.

Other background directions that would fit, if you want to swap:
- A giant slowly-turning vinyl behind the title.
- An animated waveform horizon that reacts to the beat.
- A wall of acoustic foam with the instruments floating in front.
- Sticker-bombed laptop lid.
- Toronto skyline at dusk.

## Why the instruments aren't GLB files

The instruments (keyboard, guitar, kick, snare, synth, mic, headphones, speaker, cassette, vinyl, pad controller, maracas, notes) are built from three.js primitives in `src/three/instruments/`. That's on purpose:

- **They're animatable part by part:** keys press, strings wobble, reels spin, the synth's screen shows a live spectrum. A single baked GLB can't do that without rigging.
- **They're tiny:** no multi-MB downloads before the hero appears.
- **They match each other:** same toy-plastic material and palette (`src/three/materials.ts`, `palette.ts`).

**Swapping in GLBs:**
1. Grab a model (CC0 is easiest: [Poly Pizza](https://poly.pizza), [Quaternius](https://quaternius.com), or CC-BY from [Sketchfab](https://sketchfab.com), credited in the footer).
2. Put it in `public/models/`.
3. In `src/sections/HeroScene.tsx`, render it inside an `InstrumentRig` slot with drei's `useGLTF`:

```tsx
import { useGLTF } from '@react-three/drei'

function Trumpet() {
  const { scene } = useGLTF('/models/trumpet.glb')
  return <primitive object={scene} scale={0.8} />
}
```

`InstrumentRig` gives it floating, hover, click-squash and beat-bounce for free.

## How the audio works

- **`src/audio/engine.ts`:** a Tone.js engine with every voice synthesized (membrane kick, noise snare/hats, FM keys, pluck, mono lead, a "vox" formant synth). It's code-split and only loads on the first click, so it never blocks the page.
- **`src/store/jam.ts`:** the sequencer state (zustand): tracks, steps, BPM, swing, presets, share-link encoding (`#beat=...`).
- **`src/audio/bus.ts`:** every note that plays is broadcast on a tiny event bus, synced to the audio clock. 3D objects subscribe through `usePulse()` (`src/three/usePulse.ts`) to bounce, glow or wobble on specific sounds.
- **Custom samples:** dropped files are decoded locally and never uploaded anywhere. Clips are trimmed to 1.6 s.

## Project layout

```
src/
  app/          Next.js routes: layout.tsx (fonts, metadata, nav/footer), page.tsx (home),
                venue/, team/, apply/ and not-found.tsx. Page titles live here.
  views/        The page components those routes render (Home, Venue, Team, Apply, NotFound)
  components/   Nav, Footer, Marquee and SiteShell (the parts that stay between pages)
  sections/     Home page sections (hero, about, schedule, jam, prizes, faq, cta)
  sections/jam/ Sequencer UI: transport, sound browser, channel rack, keys, visualizer
  three/        Shared 3D: MouseParallax, InstrumentRig, materials, LazyCanvas, hooks
  three/instruments/  The procedural instruments
  venue/        The venue diorama
  apply/        Producer pass drawing + Rapier lanyard
  audio/        Tone.js engine, sound list, trigger bus
  store/        zustand stores (jam, vibe)
  data/         All the copy: edit these
  styles/       Global tokens and utility classes
```

## Notes

- **Performance:** each 3D canvas only mounts when it scrolls near the viewport, and pauses rendering when off-screen. With `prefers-reduced-motion` on, the hero parallax, sparkle drift, tracklist auto-advance and scroll reveals are switched off.
- **Mouse parallax:** `src/three/MouseParallax.tsx` is your component, adapted. The mouse is kept in a ref instead of state so it doesn't re-render, damping is frame-rate independent, and it takes a `target` to orbit around.
- **Physics warning:** the console warning "using deprecated parameters for the initialization function" comes from Rapier's WASM loader inside `@react-three/rapier`. It's harmless.
- **Server rendering:** pages are prerendered to HTML at build time, so the text is there for search engines and link previews. The 3D scenes and audio only start in the browser.
- **Console notices you can ignore:** "was preloaded using link preload but not used" is Next prefetching the pages linked in the nav so they open instantly.
- **`AGENTS.md`:** Next writes this note for AI coding tools on every `next dev`. It's safe to leave alone.
- **React version:** React is pinned to `~19.3` because `@react-three/fiber` 9.8 declares a peer range below 19.4.
